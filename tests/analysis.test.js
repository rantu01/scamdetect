import { describe, expect, it } from 'vitest';
import { analyzeText, normalizeText, inputHash } from '@/lib/analysis/text';
import { analyzeUrl, inspectUrlString, isPrivateAddress } from '@/lib/analysis/url';
import { combineSignals, riskLevel } from '@/lib/analysis/scoring';
import { requestAiAssessment } from '@/lib/analysis/ai-provider';
import { demoScenarios } from '@/lib/demo-scenarios';

const fakeDns = (host) => Promise.resolve([{ address: '93.184.216.34', family: 4 }]);

describe('risk tiers', () => {
  it('maps scores to the four documented bands', () => {
    expect(riskLevel(0)).toBe('low');
    expect(riskLevel(29)).toBe('low');
    expect(riskLevel(30)).toBe('medium');
    expect(riskLevel(59)).toBe('medium');
    expect(riskLevel(60)).toBe('high');
    expect(riskLevel(79)).toBe('high');
    expect(riskLevel(80)).toBe('critical');
    expect(riskLevel(100)).toBe('critical');
  });

  it('clamps a transparent sum and records contributions', () => {
    const signals = [{ weight: 32, severity: 'high', category: 'fake_job_offer' }, { weight: 38, severity: 'critical', category: 'otp_theft' }];
    const result = combineSignals(signals);
    expect(result.riskScore).toBe(70);
    expect(result.matchedWeight).toBe(70);
    expect(result.riskLevel).toBe('high');
    expect(combineSignals([{ weight: 90, severity: 'high', category: 'phishing' }, { weight: 40, severity: 'high', category: 'phishing' }]).riskScore).toBe(100);
  });
});

describe('text analysis', () => {
  it('scores the labelled fake-job sample with traceable signals', async () => {
    const result = await analyzeText({ text: demoScenarios[0].content });
    const { analysis } = result;
    expect(analysis.riskScore).toBeGreaterThanOrEqual(60);
    expect(analysis.category).toBe('fake_job_offer');
    expect(analysis.detectedSignals.map((signal) => signal.ruleId)).toContain('advance_fee');
    expect(analysis.detectedSignals.map((signal) => signal.ruleId)).toContain('job_offer');
    expect(analysis.recommendations.length).toBeGreaterThan(0);
    expect(analysis.explanation).toContain('heuristic');
    expect(analysis.scoring.matchedWeight).toBeGreaterThan(0);
  });

  it('produces Bangla explanations on request', async () => {
    const result = await analyzeText({ text: demoScenarios[1].content, language: 'bn' });
    expect(result.analysis.language).toBe('bn');
    expect(result.analysis.detectedSignals[0].nameBn).toBeTruthy();
    expect(result.analysis.explanation).toMatch(/[\u0980-\u09FF]/);
    expect(result.analysis.category).toBe('otp_theft');
  });

  it('does not invent signals for benign text', async () => {
    const result = await analyzeText({ text: 'The meeting is scheduled for 3 PM. Please bring the quarterly report.' });
    expect(result.analysis.riskScore).toBe(0);
    expect(result.analysis.riskLevel).toBe('low');
    expect(result.analysis.category).toBe('unknown');
    expect(result.analysis.detectedSignals).toHaveLength(0);
  });

  it('rejects empty input and caps oversized input', async () => {
    await expect(analyzeText({ text: '   ' })).rejects.toThrow('EMPTY_INPUT');
    expect(normalizeText('a'.repeat(50000)).length).toBeLessThanOrEqual(20000);
    expect(inputHash('same text')).toBe(inputHash('same text'));
  });

  it('treats negation as a signal-suppressing context for passwords', async () => {
    const result = await analyzeText({ text: 'We will never ask for your password.' });
    expect(result.analysis.detectedSignals.map((signal) => signal.ruleId)).not.toContain('password_request');
  });
});

describe('URL analysis', () => {
  it('blocks private, loopback and metadata addresses before any network access', async () => {
    for (const target of ['http://127.0.0.1/admin', 'http://10.0.0.5/', 'http://169.254.169.254/latest/meta-data']) {
      const result = await analyzeUrl({ url: target });
      expect(result.analysis.riskScore).toBe(100);
      expect(result.analysis.riskLevel).toBe('critical');
      expect(result.analysis.urlDetails.networkBlocked).toBe(true);
      expect(result.analysis.detectedSignals.map((signal) => signal.ruleId)).toContain('internal');
    }
  });

  it('identifies lookalike, suspicious TLD and credential parameters', async () => {
    const result = await analyzeUrl({
      url: 'http://bank-login.verify-account.xyz/session?otp=confirm',
      dnsLookup: fakeDns,
    });
    const ids = result.analysis.detectedSignals.map((signal) => signal.ruleId);
    expect(ids).toContain('lookalike');
    expect(ids).toContain('tld');
    expect(ids).toContain('params');
    expect(ids).toContain('no_https');
    expect(result.analysis.riskScore).toBeGreaterThanOrEqual(60);
  });

  it('does not flag a plain HTTPS domain as dangerous', async () => {
    const result = await analyzeUrl({ url: 'https://example.com/about', dnsLookup: fakeDns });
    expect(result.analysis.riskScore).toBe(0);
    expect(result.analysis.urlDetails.domain).toBe('example.com');
    expect(result.analysis.urlDetails.https).toBe(true);
  });

  it('rejects embedded credentials and unsupported schemes', async () => {
    await expect(analyzeUrl({ url: 'https://user:pass@example.com' })).rejects.toThrow();
    await expect(analyzeUrl({ url: 'file:///etc/passwd' })).rejects.toThrow();
  });

  it('recognises internal IPv6 ranges', () => {
    expect(isPrivateAddress('::1')).toBe(true);
    expect(isPrivateAddress('fe80::1')).toBe(true);
    expect(isPrivateAddress('::ffff:192.168.1.1')).toBe(true);
    expect(isPrivateAddress('93.184.216.34')).toBe(false);
  });
});

describe('AI seam', () => {
  it('is disabled when no provider is configured', async () => {
    const result = await requestAiAssessment({ text: 'hello' });
    expect(result.status).toBe('disabled');
    expect(result.assessment).toBeNull();
  });
});
