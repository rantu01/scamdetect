import { ok, withErrorHandling, ApiError } from '@/lib/errors';
import { assertSameOrigin, requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { errors } from '@/lib/errors';
import { auditRequest } from '@/lib/audit';
import { saveUpload, validateImage } from '@/lib/uploads';
import { analyzeImage, OcrUnavailableError } from '@/lib/analysis/image';
import { persistAnalysis } from '@/lib/analysis/store';
import { requestAiAssessment, attachAiAssessment } from '@/lib/analysis/ai-provider';

export const POST = withErrorHandling(async (request) => {
  assertSameOrigin(request);
  const limit = checkRateLimit(`analyze-image:${clientKey(request)}`, { windowMs: 60_000, max: 10 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);

  const form = await request.formData().catch(() => null);
  const file = form?.get('image');
  if (!file || typeof file.arrayBuffer !== 'function') {
    throw errors.badRequest('Select a PNG, JPG, or WEBP image');
  }
  if (file.size > 5 * 1024 * 1024) throw errors.badRequest('Image exceeds the size limit');

  const buffer = Buffer.from(await file.arrayBuffer());
  validateImage(file.type, buffer);
  const language = form.get('language') === 'bn' ? 'bn' : 'en';
  const detail = form.get('detail') === 'technical' ? 'technical' : 'simple';

  let result;
  try {
    result = await analyzeImage({ buffer, language, detail });
  } catch (error) {
    if (error instanceof OcrUnavailableError) {
      throw new ApiError(503, 'OCR_UNAVAILABLE', 'OCR could not read this image. Paste the text manually instead.');
    }
    if (error?.code === 'VALIDATION_ERROR') throw error;
    throw new ApiError(503, 'OCR_UNAVAILABLE', 'OCR processing failed. Paste the text manually instead.');
  }

  const ai = await requestAiAssessment({
    text: result.extractedText,
    language,
    context: {
      category: result.analysis.category,
      riskScore: result.analysis.riskScore,
      inputType: 'image',
    },
  });
  if (ai.status !== 'disabled') {
    result.analysis = { ...attachAiAssessment(result.analysis, ai), aiStatus: ai.status };
  }

  const upload = await saveUpload({ buffer, mime: file.type, userId: user.id, purpose: 'ocr' });
  const saved = await persistAnalysis(user.id, result);
  await auditRequest(request, {
    actorId: user.id,
    action: 'analysis.image',
    targetType: 'analysis',
    targetId: saved?.id || upload.id,
    metadata: { riskLevel: result.analysis.riskLevel, uploadId: upload.id },
  });

  return ok({
    analysis: result.analysis,
    extractedText: result.extractedText,
    suspiciousPhrases: result.suspiciousPhrases,
    uploadId: upload.id,
    savedId: saved?.id || null,
  });
});
