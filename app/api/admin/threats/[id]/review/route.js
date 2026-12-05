import { ok, withErrorHandling } from '@/lib/errors';
import { assertSameOrigin, requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { errors } from '@/lib/errors';
import { parseJson, requireObjectId } from '@/lib/validate';
import { reviewThreat, archiveThreat } from '@/lib/threats';
import { auditRequest } from '@/lib/audit';
import { z } from 'zod';

export const POST = withErrorHandling(async (request, context) => {
  assertSameOrigin(request);
  const limit = checkRateLimit(`admin-threat-review:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request, ['moderator', 'admin']);
  const { id } = await context.params;
  requireObjectId(id, 'threat id');
  const body = await request.json().catch(() => ({}));
  const action = body.action;

  if (action === 'archive') {
    await archiveThreat(id, user);
    await auditRequest(request, {
      actorId: user.id,
      action: 'admin.threat.archive',
      targetType: 'threat',
      targetId: id,
    });
    return ok({ archived: true });
  }

  const data = await parseJson(request, z.object({
    verificationStatus: z.enum(['verified', 'reference', 'pending']),
    reliability: z.enum(['informational', 'moderate', 'high']).optional(),
    moderatorNotes: z.string().trim().max(2000).optional(),
  }));
  const threat = await reviewThreat(id, user, data);
  await auditRequest(request, {
    actorId: user.id,
    action: 'admin.threat.review',
    targetType: 'threat',
    targetId: id,
    metadata: { verificationStatus: data.verificationStatus },
  });
  return ok({ threat });
});
