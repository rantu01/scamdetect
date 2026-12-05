import { ok, withErrorHandling, errors } from '@/lib/errors';
import { parseJson } from '@/lib/validate';
import { assertSameOrigin, getSessionFromRequest } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { auditRequest } from '@/lib/audit';
import { urlAnalysisSchema } from '@/lib/analysis/schemas';
import { analyzeUrl, normalizeError } from '@/lib/analysis/url';
import { persistAnalysis, reputationLookup } from '@/lib/analysis/store';
import { requestAiAssessment, attachAiAssessment } from '@/lib/analysis/ai-provider';

export const POST = withErrorHandling(async (request) => {
  assertSameOrigin(request);
  const limit = checkRateLimit(`analyze-url:${clientKey(request)}`, { windowMs: 60_000, max: 20 });
  if (!limit.allowed) throw errors.tooMany();

  const body = await parseJson(request, urlAnalysisSchema);
  const context = await getSessionFromRequest(request);
  if (!context && process.env.FEATURE_GUEST_ANALYSIS === 'false') {
    throw errors.forbidden('Sign in to use the analysis engine');
  }

  let result;
  try {
    result = await analyzeUrl({
      url: body.url,
      language: body.language,
      detail: body.detail,
      reputationLookup,
      followRedirects: process.env.URL_FOLLOW_REDIRECTS === 'true',
    });
  } catch (error) {
    throw errors.badRequest(normalizeError(error));
  }

  const ai = await requestAiAssessment({
    text: `URL: ${result.parsedUrl?.normalized || body.url}\nDomain: ${result.parsedUrl?.host || ''}\nSignals: ${result.analysis.detectedSignals.map((s) => s.name).join(', ') || 'none'}`,
    language: body.language,
    context: {
      category: result.analysis.category,
      riskScore: result.analysis.riskScore,
      inputType: 'url',
    },
  });
  if (ai.status !== 'disabled') {
    result.analysis = { ...attachAiAssessment(result.analysis, ai), aiStatus: ai.status };
  }

  const saved = await persistAnalysis(context?.user?.id, result);
  await auditRequest(request, {
    actorId: context?.user?.id || null,
    action: 'analysis.url',
    targetType: 'analysis',
    targetId: saved?.id || null,
    metadata: { riskLevel: result.analysis.riskLevel, networkBlocked: result.analysis.urlDetails.networkBlocked },
  });

  return ok({ analysis: result.analysis, savedId: saved?.id || null });
});
