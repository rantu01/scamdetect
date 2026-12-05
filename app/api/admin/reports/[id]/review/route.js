import { ok, withErrorHandling } from '@/lib/errors';
import { assertSameOrigin, requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { errors } from '@/lib/errors';
import { parseJson, requireObjectId } from '@/lib/validate';
import { reviewReport, publicReport } from '@/lib/reports';
import { auditRequest } from '@/lib/audit';
import { z } from 'zod';

export const POST = withErrorHandling(async (request, context) => {
  assertSameOrigin(request);
  const limit = checkRateLimit(`admin-report-review:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request, ['moderator', 'admin']);
  const { id } = await context.params;
  requireObjectId(id, 'report id');
  const data = await parseJson(request, z.object({
    status: z.enum(['under_investigation', 'verified', 'rejected', 'resolved']),
    moderatorNotes: z.string().trim().max(2000).optional(),
  }).refine((value) => value.status !== 'rejected' || value.moderatorNotes, 'Rejected reports require moderator notes'));
  const report = await reviewReport(id, user, data);
  await auditRequest(request, {
    actorId: user.id,
    action: 'admin.report.review',
    targetType: 'report',
    targetId: id,
    metadata: { status: data.status, previousStatus: report.status },
  });
  return ok({ report: publicReport(report) });
});
