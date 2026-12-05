import { ok, withErrorHandling } from '@/lib/errors';
import { requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { pagination } from '@/lib/validate';
import { errors } from '@/lib/errors';
import { buildHistoryFilter, listAnalyses } from '@/lib/analysis/store';

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`history:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();

  const { user } = await requireAuth(request);
  const { page, limit: perPage } = pagination(request.nextUrl.searchParams);
  const filter = await buildHistoryFilter(request.nextUrl.searchParams, user.id);
  return ok(await listAnalyses({ userId: user.id, filter, page, limit: perPage }));
});
