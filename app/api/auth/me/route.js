import { ok, withErrorHandling } from '@/lib/errors';
import { requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { errors } from '@/lib/errors';

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`me:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  return ok({ user });
});
