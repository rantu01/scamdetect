import { ok, withErrorHandling } from '@/lib/errors';
import { assertSameOrigin, requireAuth } from '@/lib/auth';
import { parseJson, requireObjectId } from '@/lib/validate';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { errors } from '@/lib/errors';
import { getReport, publicReport, reportPatchSchema, updateReport } from '@/lib/reports';
import { auditRequest } from '@/lib/audit';

export const GET = withErrorHandling(async (request, context) => {
  const limit = checkRateLimit(`report-read:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { id } = await context.params;
  requireObjectId(id, 'report id');
  return ok({ report: publicReport(await getReport(id, user)) });
});

export const PATCH = withErrorHandling(async (request, context) => {
  assertSameOrigin(request);
  const { user } = await requireAuth(request);
  const { id } = await context.params;
  requireObjectId(id, 'report id');
  const patch = await parseJson(request, reportPatchSchema);
  const updated = await updateReport(id, user, patch);
  await auditRequest(request, {
    actorId: user.id,
    action: patch.appeal ? 'report.appeal' : 'report.update',
    targetType: 'report',
    targetId: id,
  });
  return ok({ report: publicReport(updated) });
});
