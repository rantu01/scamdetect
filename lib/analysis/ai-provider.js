// Optional AI seam. Disabled by default and never the sole basis for a score.
// Provider output is treated as untrusted, length-capped text.
export async function requestAiAssessment({ text, language = 'en' } = {}) {
  const provider = process.env.AI_PROVIDER || 'none';
  if (provider === 'none' || !process.env.AI_ENDPOINT || !process.env.AI_API_KEY) {
    return { status: 'disabled', assessment: null };
  }

  try {
    const timeout = Number.parseInt(process.env.AI_TIMEOUT_MS, 10) || 8000;
    const response = await fetch(process.env.AI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.AI_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'default',
        language,
        text: String(text).slice(0, 6000),
        instruction: 'Return JSON with a short summary and confidence. Do not assert verified facts.',
      }),
      signal: AbortSignal.timeout(timeout),
    });
    if (!response.ok) return { status: 'unavailable', assessment: null };

    const raw = await response.text();
    if (raw.length > 8000) return { status: 'unavailable', assessment: null };
    const parsed = JSON.parse(raw);
    return {
      status: 'available',
      assessment: {
        summary: String(parsed.summary || '').slice(0, 600),
        confidence: String(parsed.confidence || 'unknown').slice(0, 40),
        note: 'AI-generated context only; not a verified fact and not used in scoring.',
      },
    };
  } catch {
    return { status: 'unavailable', assessment: null };
  }
}

export function attachAiAssessment(analysis, aiResult) {
  if (!aiResult?.assessment?.summary) return analysis;
  return {
    ...analysis,
    aiAssessment: aiResult.assessment,
    provenance: {
      ...analysis.provenance,
      aiAssessment: aiResult.assessment,
    },
  };
}
