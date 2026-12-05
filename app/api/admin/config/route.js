import { ok, withErrorHandling } from '@/lib/errors';
import { assertSameOrigin, requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { errors } from '@/lib/errors';
import * as db from '@/lib/db';
import { redactConfigItem, redactConfigValue } from '@/lib/admin-config';

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`admin-config:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request, ['admin']);
  const params = request.nextUrl.searchParams;
  const key = params.get('key');
  const filter = key ? { key } : {};
  const [items, total] = await Promise.all([
    db.findMany('system_settings', { filter, sort: { key: 1 } }),
    db.count('system_settings', filter),
  ]);
  return ok({ items: items.map(redactConfigItem), page: 1, limit: total, total });
});

export const POST = withErrorHandling(async (request) => {
  assertSameOrigin(request);
  const { user } = await requireAuth(request, ['admin']);
  const body = await request.json().catch(() => ({}));
  if (!body.key || typeof body.key !== 'string') throw errors.badRequest('Key is required');
  await db.insertOne('system_settings', {
    key: body.key,
    value: body.value ?? null,
    updatedAt: new Date(),
  });
  return ok({ key: body.key, value: redactConfigValue(body.key, body.value) }, 201);
});

export const PATCH = withErrorHandling(async (request) => {
  assertSameOrigin(request);
  const { user } = await requireAuth(request, ['admin']);
  const body = await request.json().catch(() => ({}));
  if (!body.key || typeof body.key !== 'string') throw errors.badRequest('Key is required');
  await db.updateOne('system_settings', { key: body.key }, { $set: { value: body.value ?? null, updatedAt: new Date() } });
  return ok({ key: body.key, value: redactConfigValue(body.key, body.value) });
});

export const DELETE = withErrorHandling(async (request) => {
  assertSameOrigin(request);
  const { user } = await requireAuth(request, ['admin']);
  const params = request.nextUrl.searchParams;
  const key = params.get('key');
  if (!key) throw errors.badRequest('Key is required');
  await db.deleteOne('system_settings', { key });
  return ok({ deleted: true });
});
