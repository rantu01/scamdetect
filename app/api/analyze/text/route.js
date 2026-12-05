import { ok, withErrorHandling, errors } from '@/lib/errors';
import { parseJson } from '@/lib/validate';
import { assertSameOrigin, getSessionFromRequest } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { auditRequest } from '@/lib/audit';
import { textAnalysisSchema } from '@/lib/analysis/schemas';
import { analyzeText } from '@/lib/analysis/text';
import { localThreatIntelLookup, persistAnalysis } from '@/lib/analysis/store';
import { requestAiAssessment, attachAiAssessment } from '@/lib/analysis/ai-provider';

export const POST = withErrorHandling(async (request) => {
  assertSameOrigin(request);
  const limit = checkRateLimit(`analyze-text:${clientKey(request)}`, { windowMs: 60_000, max: 20 });
  if (!limit.allowed) throw errors.tooMany();

  const body = await parseJson(request, textAnalysisSchema);
  const context = await getSessionFromRequest(request);
  if (!context && process.env.FEATURE_GUEST_ANALYSIS === 'false') {
    throw errors.forbidden('Sign in to use the analysis engine');
  }

  let result;
  try {
    result = await analyzeText({
      text: body.text,
      language: body.language,
      detail: body.detail,
      inputType: body.inputType,
      intelLookup: localThreatIntelLookup,
    });
  } catch (error) {
    if (error?.message === 'EMPTY_INPUT') throw errors.badRequest('Enter text to analyze');
    throw error;
  }

  const ai = await requestAiAssessment({
    text: body.text,
    language: body.language,
    context: {
      category: result.analysis.category,
      riskScore: result.analysis.riskScore,
      inputType: body.inputType || 'text',
    },
  });
  if (ai.status !== 'disabled') {
    result.analysis = { ...attachAiAssessment(result.analysis, ai), aiStatus: ai.status };
  }

  const saved = await persistAnalysis(context?.user?.id, result);
  await auditRequest(request, {
    actorId: context?.user?.id || null,
    action: 'analysis.text',
    targetType: 'analysis',
    targetId: saved?.id || null,
    metadata: { riskLevel: result.analysis.riskLevel, category: result.analysis.category },
  });

  return ok({ analysis: result.analysis, savedId: saved?.id || null });
});
