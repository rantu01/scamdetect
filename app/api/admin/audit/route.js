import { ok, withErrorHandling } from '@/lib/errors';
import { requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { errors } from '@/lib/errors';
import { pagination } from '@/lib/validate';
import { listModerationLogs } from '@/lib/threats';

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`admin-audit:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request, ['moderator', 'admin']);
  const { page, limit: perPage } = pagination(request.nextUrl.searchParams);
  return ok(await listModerationLogs({ user, page, limit: perPage }));
});
