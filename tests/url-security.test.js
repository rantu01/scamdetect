import { describe, expect, it } from 'vitest';
import { analyzeUrl, inspectUrlString, isPrivateAddress } from '@/lib/analysis/url';

const publicDns = () => Promise.resolve([{ address: '93.184.216.34', family: 4 }]);

describe('isPrivateAddress (SSRF address classifier)', () => {
  it.each([
    '127.0.0.1',
    '127.255.255.255',
    '10.0.0.5',
    '10.255.255.255',
    '172.16.0.1',
    '172.31.255.255',
    '192.168.1.1',
    '192.168.255.255',
    '169.254.169.254',
    '0.0.0.0',
    '100.64.0.1',
    '192.0.0.9',
    '198.18.0.1',
    '224.0.0.1',
    '255.255.255.255',
    '::1',
    '::',
    'fc00::1',
    'fd12:3456::1',
    'fe80::1',
    '2001:db8::1',
    '64:ff9b::1',
    '::ffff:127.0.0.1',
    '::ffff:10.0.0.5',
  ])('treats %s as private/blocked', (address) => {
    expect(isPrivateAddress(address)).toBe(true);
  });

  it.each(['93.184.216.34', '1.1.1.1', '2001:4860:4860::8888'])('treats %s as public', (address) => {
    expect(isPrivateAddress(address)).toBe(false);
  });
});

describe('analyzeUrl SSRF guards', () => {
  it('blocks IPv4 private targets before network access', async () => {
    for (const url of ['http://127.0.0.1/', 'http://10.0.0.5/', 'http://169.254.169.254/']) {
      const result = await analyzeUrl({ url, dnsLookup: publicDns });
      expect(result.analysis.riskScore).toBe(100);
      expect(result.analysis.urlDetails.networkBlocked).toBe(true);
      expect(result.analysis.category).toBe('suspicious_website');
      expect(result.analysis.detectedSignals.some((signal) => signal.ruleId === 'internal')).toBe(true);
    }
  });

  it('blocks IPv6 loopback and link-local targets', async () => {
    for (const url of ['http://[::1]/', 'http://[fe80::1]/', 'http://[::ffff:127.0.0.1]/']) {
      const result = await analyzeUrl({ url, dnsLookup: publicDns });
      expect(result.analysis.riskScore).toBe(100);
      expect(result.analysis.urlDetails.networkBlocked).toBe(true);
    }
  });

  it('blocks decimal IP strings (normalized by the URL parser) and rejects bare hostnames', async () => {
    const decimal = await analyzeUrl({ url: 'http://3232235777/', dnsLookup: publicDns });
    expect(decimal.analysis.riskScore).toBe(100);
    expect(decimal.analysis.urlDetails.networkBlocked).toBe(true);
    await expect(analyzeUrl({ url: 'http://localhost/', dnsLookup: publicDns })).rejects.toThrow('INVALID_HOST');
  });

  it('does not block public domains', async () => {
    const result = await analyzeUrl({ url: 'https://example.com/about', dnsLookup: publicDns });
    expect(result.analysis.urlDetails.networkBlocked).toBe(false);
    expect(result.analysis.riskScore).toBeLessThan(100);
    expect(result.analysis.urlDetails.ipAddresses).toContain('93.184.216.34');
  });

  it('rejects embedded credentials and non-HTTP schemes', async () => {
    await expect(analyzeUrl({ url: 'http://user:pass@example.com/' })).rejects.toThrow('CREDENTIALS_IN_URL');
    await expect(analyzeUrl({ url: 'ftp://example.com/' })).rejects.toThrow('INVALID_SCHEME');
  });

  it('blocks redirect targets that resolve to private ranges', async () => {
    const privateDns = () => Promise.resolve([{ address: '127.0.0.1', family: 4 }]);
    const result = await analyzeUrl({
      url: 'http://example.com/',
      dnsLookup: publicDns,
      followRedirects: true,
      fetchImpl: async () => new Response(null, { status: 302, headers: { location: 'http://127.0.0.1/admin' } }),
    });
    expect(result.analysis.urlDetails.networkBlocked).toBe(true);
    expect(result.analysis.riskScore).toBe(100);
    expect(result.analysis.urlDetails.redirectChain[0].blocked).toBe(true);
  });
});

describe('inspectUrlString', () => {
  it('collects structural indicators without network access', () => {
    const indicators = inspectUrlString('http://bank-login.verify-account.xyz/session?otp=confirm');
    expect(indicators.some((signal) => signal.id === 'lookalike')).toBe(true);
    expect(indicators.some((signal) => signal.id === 'params')).toBe(true);
    expect(indicators.some((signal) => signal.id === 'tld')).toBe(true);
  });
});
