import * as db from '@/lib/db';
import { ok, withErrorHandling } from '@/lib/errors';
import { assertSameOrigin, requireAuth } from '@/lib/auth';
import { requireObjectId } from '@/lib/validate';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { errors } from '@/lib/errors';
import { getOwnedAnalysis } from '@/lib/analysis/store';
import { auditRequest } from '@/lib/audit';

export const GET = withErrorHandling(async (request, context) => {
  const limit = checkRateLimit(`analysis-read:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { id } = await context.params;
  requireObjectId(id, 'analysis id');

  const record = await getOwnedAnalysis(id, user);
  if (!record) throw errors.notFound();
  return ok({
    analysis: {
      id: record.id,
      inputType: record.inputType,
      riskScore: record.riskScore,
      riskLevel: record.riskLevel,
      category: record.category,
      createdAt: record.createdAt,
      ...record.analysisResult,
    },
  });
});

export const DELETE = withErrorHandling(async (request, context) => {
  assertSameOrigin(request);
  const limit = checkRateLimit(`analysis-delete:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { id } = await context.params;
  requireObjectId(id, 'analysis id');

  const record = await getOwnedAnalysis(id, user);
  if (!record) throw errors.notFound();
  await db.deleteOne('analyses', { _id: id });
  await auditRequest(request, {
    actorId: user.id,
    action: 'analysis.delete',
    targetType: 'analysis',
    targetId: id,
  });
  return ok({ deleted: true });
});
