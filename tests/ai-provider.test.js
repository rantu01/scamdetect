import { afterEach, describe, expect, it, vi } from 'vitest';
import { isFreeGoogleModel, resolveFreeGoogleModels, requestAiAssessment } from '@/lib/analysis/ai-provider';

describe('Google AI Studio free-model enforcement', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it('allows only free flash/flash-lite/gemma models and blocks pro/ultra/paid models', () => {
    expect(isFreeGoogleModel('gemini-flash-lite-latest')).toBe(true);
    expect(isFreeGoogleModel('gemini-3.1-flash-lite-preview')).toBe(true);
    expect(isFreeGoogleModel('gemini-flash-latest')).toBe(true);
    expect(isFreeGoogleModel('gemma-4-26b-a4b-it')).toBe(true);
    expect(isFreeGoogleModel('gemini-2.5-pro')).toBe(false);
    expect(isFreeGoogleModel('gemini-3.1-pro-preview')).toBe(false);
    expect(isFreeGoogleModel('gemini-pro-latest')).toBe(false);
    expect(isFreeGoogleModel('gemini-3-pro-image')).toBe(false);
  });

  it('falls back to free models even if a paid model is configured in env', () => {
    process.env.AI_MODEL = 'gemini-2.5-pro';
    process.env.AI_FALLBACK_MODELS = 'gemini-pro-latest,gemini-flash-lite-latest';
    const models = resolveFreeGoogleModels();
    expect(models).not.toContain('gemini-2.5-pro');
    expect(models).not.toContain('gemini-pro-latest');
    expect(models[0]).toBe('gemini-flash-lite-latest');
  });

  it('parses Google AI Studio JSON response and falls back on error', async () => {
    process.env.AI_PROVIDER = 'google';
    process.env.AI_API_KEY = 'test-key';
    process.env.AI_MODEL = 'gemini-flash-lite-latest';

    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('rate limited', { status: 429 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        modelVersion: 'gemini-3.1-flash-lite',
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                summary: 'This message asks for an advance fee, a common scam tactic.',
                confidence: 'high',
                riskSignals: ['Advance registration fee', 'Urgency'],
                advice: 'Do not pay upfront for a job offer.',
              }),
            }],
          },
        }],
      }), { status: 200 }));

    const result = await requestAiAssessment({ text: 'Pay 500 BDT to confirm your job.', language: 'en' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.status).toBe('available');
    expect(result.assessment.summary).toContain('advance fee');
    expect(result.assessment.confidence).toBe('high');
    expect(result.assessment.provider).toBe('google-ai-studio-free');
  });
});
