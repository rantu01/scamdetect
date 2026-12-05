import { ok, withErrorHandling } from '@/lib/errors';
import { assertSameOrigin, requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { errors } from '@/lib/errors';
import * as db from '@/lib/db';
import { parseJson } from '@/lib/validate';
import { z } from 'zod';
import { auditRequest } from '@/lib/audit';

const USER_FIELDS = ['id', 'name', 'email', 'role', 'status', 'createdAt', 'lastLoginAt'];

function publicAdminUser(user) {
  const { passwordHash, ...rest } = user;
  return Object.fromEntries(USER_FIELDS.map((key) => [key, rest[key]]));
}

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`admin-users:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request, ['admin']);
  const params = request.nextUrl.searchParams;
  const role = params.get('role');
  const status = params.get('status');
  const query = params.get('q')?.trim().slice(0, 120) || '';
  const filter = {};
  if (role && ['user', 'moderator', 'admin'].includes(role)) filter.role = role;
  if (status && ['active', 'suspended'].includes(status)) filter.status = status;
  if (query) {
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { email: { $regex: escaped, $options: 'i' } },
      { name: { $regex: escaped, $options: 'i' } },
    ];
  }
  const [items, total] = await Promise.all([
    db.findMany('users', { filter, sort: { createdAt: -1 }, skip: 0, limit: 50 }),
    db.count('users', filter),
  ]);
  return ok({ items: items.map(publicAdminUser), page: 1, limit: 50, total });
});

const userUpdateSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(['user', 'moderator', 'admin']).optional(),
  status: z.enum(['active', 'suspended']).optional(),
});

export const PATCH = withErrorHandling(async (request) => {
  assertSameOrigin(request);
  const { user } = await requireAuth(request, ['admin']);
  const data = await parseJson(request, userUpdateSchema);
  const target = await db.findOne('users', { _id: data.userId });
  if (!target) throw errors.notFound();
  if (String(target.id) === String(user.id)) throw errors.badRequest('You cannot modify your own account');
  const updates = {};
  if (data.role !== undefined) updates.role = data.role;
  if (data.status !== undefined) updates.status = data.status;
  if (Object.keys(updates).length === 0) throw errors.badRequest('No changes supplied');
  await db.updateOne('users', { _id: data.userId }, { $set: { ...updates, updatedAt: new Date() } });
  await auditRequest(request, {
    actorId: user.id,
    action: 'admin.user.update',
    targetType: 'user',
    targetId: data.userId,
    metadata: updates,
  });
  return ok({ user: publicAdminUser(await db.findOne('users', { _id: data.userId })) });
});
