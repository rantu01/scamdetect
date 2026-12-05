import { describe, expect, it } from 'vitest';
import { analyzeText, normalizeText, inputHash } from '@/lib/analysis/text';
import { analyzeUrl, normalizeUrl, inspectUrlString, isPrivateAddress } from '@/lib/analysis/url';
import { combineSignals, riskLevel } from '@/lib/analysis/scoring';
import { extractText } from '@/lib/analysis/image';
import { MAX_TEXT_LENGTH } from '@/lib/analysis/text';

describe('text analysis edge cases', () => {
  it('rejects empty string', async () => {
    await expect(analyzeText({ text: '' })).rejects.toThrow('EMPTY_INPUT');
  });

  it('rejects whitespace-only text', async () => {
    await expect(analyzeText({ text: '   \n\t   ' })).rejects.toThrow('EMPTY_INPUT');
  });

  it('rejects control-character-only text', async () => {
    await expect(analyzeText({ text: '\u0000\u0001\u007f' })).rejects.toThrow('EMPTY_INPUT');
  });

  it('strips control characters from valid text', async () => {
    const result = await analyzeText({ text: 'hello\u0000 world\u001f' });
    expect(result.analysis.riskLevel).toBe('low');
  });

  it('clamps oversized input without error', async () => {
    const longText = 'a'.repeat(MAX_TEXT_LENGTH + 5000);
    const result = await analyzeText({ text: longText });
    expect(result.inputHash).toBeTruthy();
    expect(result.analysis.riskLevel).toBe('low');
  });

  it('scores Bangla-only scam text', async () => {
    const result = await analyzeText({
      text: 'আপনার অ্যাকাউন্ট সাসপেন্ড হতে যাচ্ছে। ওটপি কোড এখনই পাঠান।',
      language: 'bn',
    });
    expect(result.analysis.language).toBe('bn');
    expect(result.analysis.riskScore).toBeGreaterThanOrEqual(30);
    expect(result.analysis.explanation).toMatch(/[\u0980-\u09FF]/);
  });

  it('returns low risk for benign mixed text', async () => {
    const result = await analyzeText({
      text: 'Hello team, please find the quarterly report attached. Meeting at 3 PM in conference room B.',
    });
    expect(result.analysis.riskScore).toBe(0);
    expect(result.analysis.riskLevel).toBe('low');
    expect(result.analysis.category).toBe('unknown');
    expect(result.analysis.detectedSignals).toHaveLength(0);
  });

  it('produces stable inputHash for identical text', async () => {
    const text = 'Consistent input for hashing check.';
    const a = inputHash(text);
    const b = inputHash(text);
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('url analysis edge cases', () => {
  const publicDns = () => Promise.resolve([{ address: '93.184.216.34', family: 4 }]);

  it('rejects empty URL', async () => {
    await expect(analyzeUrl({ url: '' })).rejects.toThrow('EMPTY_URL');
  });

  it('rejects whitespace-only URL', async () => {
    await expect(analyzeUrl({ url: '   ' })).rejects.toThrow();
  });

  it('rejects ftp and javascript schemes', async () => {
    await expect(analyzeUrl({ url: 'ftp://example.com/' })).rejects.toThrow('INVALID_SCHEME');
    await expect(analyzeUrl({ url: 'javascript:alert(1)' })).rejects.toThrow('INVALID_SCHEME');
    await expect(analyzeUrl({ url: 'data:text/html,<script>' })).rejects.toThrow('INVALID_SCHEME');
  });

  it('accepts www-prefixed URL without scheme', async () => {
    const result = await analyzeUrl({ url: 'www.example.com', dnsLookup: publicDns });
    expect(result.analysis.urlDetails.networkBlocked).toBe(false);
    expect(result.parsedUrl.normalized).toContain('https://');
  });

  it('normalizes http port 80 and https port 443 away', async () => {
    const result = await analyzeUrl({ url: 'http://example.com:80/', dnsLookup: publicDns });
    expect(result.analysis.urlDetails.domain).toBe('example.com');
    const httpsResult = await analyzeUrl({ url: 'https://example.com:443/', dnsLookup: publicDns });
    expect(httpsResult.analysis.urlDetails.domain).toBe('example.com');
  });

  it('flags non-standard port', async () => {
    const result = await analyzeUrl({ url: 'https://example.com:8443/', dnsLookup: publicDns });
    expect(result.analysis.detectedSignals.some((s) => s.ruleId === 'port')).toBe(true);
  });

  it('flags http as no_https', async () => {
    const result = await analyzeUrl({ url: 'http://example.com/', dnsLookup: publicDns });
    expect(result.analysis.detectedSignals.some((s) => s.ruleId === 'no_https')).toBe(true);
  });

  it('detects excessive subdomains', async () => {
    const result = await analyzeUrl(
      { url: 'https://a.b.c.d.example.com/', dnsLookup: publicDns },
    );
    expect(result.analysis.detectedSignals.some((s) => s.ruleId === 'subdomains')).toBe(true);
  });

  it('detects hyphen-heavy hostname', async () => {
    const result = await analyzeUrl(
      { url: 'https://a-b-c-d-e-example.com/', dnsLookup: publicDns },
    );
    expect(result.analysis.detectedSignals.some((s) => s.ruleId === 'hyphens')).toBe(true);
  });

  it('detects long hostname', async () => {
    const longHost = 'a'.repeat(70) + '.com';
    const result = await analyzeUrl({ url: `https://${longHost}/`, dnsLookup: publicDns });
    expect(result.analysis.detectedSignals.some((s) => s.ruleId === 'long_host')).toBe(true);
  });

  it('flags high-abuse TLD', async () => {
    const result = await analyzeUrl({ url: 'https://example.xyz/', dnsLookup: publicDns });
    expect(result.analysis.detectedSignals.some((s) => s.ruleId === 'tld')).toBe(true);
  });

  it('flags credential parameters', async () => {
    const result = await analyzeUrl({ url: 'https://example.com/?otp=1234', dnsLookup: publicDns });
    expect(result.analysis.detectedSignals.some((s) => s.ruleId === 'params')).toBe(true);
  });

  it('handles DNS resolution failure gracefully', async () => {
    const failingDns = () => Promise.reject(new Error('ENOTFOUND'));
    const result = await analyzeUrl({ url: 'https://nonexistent.example.invalid/', dnsLookup: failingDns });
    expect(result.analysis.detectedSignals.some((s) => s.ruleId === 'dns_failed')).toBe(true);
    expect(result.analysis.riskScore).toBeGreaterThan(0);
  });
});

describe('scoring edge cases', () => {
  it('clamps combined weight to 100', () => {
    const signals = [
      { weight: 60, severity: 'high', category: 'phishing' },
      { weight: 60, severity: 'high', category: 'phishing' },
    ];
    const result = combineSignals(signals);
    expect(result.riskScore).toBe(100);
    expect(result.riskLevel).toBe('critical');
  });

  it('clamps negative to zero', () => {
    const result = combineSignals([], -999);
    expect(result.riskScore).toBe(0);
    expect(result.riskLevel).toBe('low');
    expect(result.category).toBe('unknown');
  });

  it('maps risk tiers at boundaries', () => {
    expect(riskLevel(0)).toBe('low');
    expect(riskLevel(29)).toBe('low');
    expect(riskLevel(30)).toBe('medium');
    expect(riskLevel(59)).toBe('medium');
    expect(riskLevel(60)).toBe('high');
    expect(riskLevel(79)).toBe('high');
    expect(riskLevel(80)).toBe('critical');
    expect(riskLevel(100)).toBe('critical');
    expect(riskLevel(150)).toBe('critical');
  });

  it('confidence is low for no matches', () => {
    expect(combineSignals([]).confidence).toBe('low');
    expect(combineSignals([{ weight: 10, severity: 'low', category: 'unknown' }]).confidence).toBe('low');
  });

  it('confidence is high with two strong signals', () => {
    const signals = [
      { weight: 30, severity: 'critical', category: 'otp_theft' },
      { weight: 30, severity: 'critical', category: 'otp_theft' },
    ];
    expect(combineSignals(signals).confidence).toBe('high');
  });
});

describe('image OCR unavailable path', () => {
  it('normalizeImage rejects non-image buffer', async () => {
    await expect(extractText(Buffer.from('not an image'))).rejects.toMatchObject({
      code: 'OCR_UNAVAILABLE',
    });
  });
});

describe('url string inspection edge cases', () => {
  it('returns empty for unparseable input', () => {
    expect(inspectUrlString('not a url at all')).toEqual([]);
    expect(inspectUrlString('')).toEqual([]);
  });

  it('classifies public and private addresses', () => {
    expect(isPrivateAddress('8.8.8.8')).toBe(false);
    expect(isPrivateAddress('1.1.1.1')).toBe(false);
    expect(isPrivateAddress('192.168.1.1')).toBe(true);
    expect(isPrivateAddress('::1')).toBe(true);
  });
});
