import { ok, withErrorHandling } from '@/lib/errors';
import { assertSameOrigin, requireAuth } from '@/lib/auth';
import { parseJson, requireObjectId } from '@/lib/validate';
import { strictObject } from '@/lib/validate';
import { z } from 'zod';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { errors } from '@/lib/errors';
import { addSaved, listSaved, removeSaved } from '@/lib/saved';

const saveSchema = strictObject({
  targetType: z.enum(['analysis', 'report', 'intel']),
  targetId: z.string().regex(/^[a-f0-9]{24}$/i),
  note: z.string().trim().max(500).optional(),
});

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`saved:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  return ok(await listSaved(user.id));
});

export const POST = withErrorHandling(async (request) => {
  assertSameOrigin(request);
  const { user } = await requireAuth(request);
  const data = await parseJson(request, saveSchema);
  return ok({ item: await addSaved(user.id, user, data) }, 201);
});

export const DELETE = withErrorHandling(async (request) => {
  assertSameOrigin(request);
  const { user } = await requireAuth(request);
  const targetType = request.nextUrl.searchParams.get('targetType') || '';
  const targetId = request.nextUrl.searchParams.get('targetId') || '';
  requireObjectId(targetId, 'target id');
  return ok({ deleted: (await removeSaved(user.id, targetType, targetId)).deletedCount > 0 });
});
