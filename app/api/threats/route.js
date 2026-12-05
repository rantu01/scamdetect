import { ok, withErrorHandling } from '@/lib/errors';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { errors } from '@/lib/errors';
import { listThreats } from '@/lib/threats';

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`threats:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const params = request.nextUrl.searchParams;
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);
  const requested = Number.parseInt(params.get('limit'), 10) || 20;
  return ok(await listThreats({ params, page, limit: Math.min(100, Math.max(1, requested)) }));
});
