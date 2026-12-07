import { withErrorHandling, ok, errors } from '@/lib/errors';
import { requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { parseJson } from '@/lib/validate';
import { z } from 'zod';
import * as db from '@/lib/db';

const tfaSchema = z.object({
  userId: z.string(),
  serviceName: z.string().min(1).max(100),
  secretKey: z.string().min(1).max(200),
  backupCodes: z.string().optional(),
});

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:tfa:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const uid = searchParams.get('userId');
  if (uid !== user.id) throw errors.forbidden();
  const accounts = await db.findMany('service_2fa_accounts', {
    filter: { userId: await db.toRef(user.id) },
    sort: { createdAt: -1 },
  });
  return ok(accounts);
});

export const POST = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:tfa:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const data = await parseJson(request, tfaSchema);
  if (data.userId !== user.id) throw errors.forbidden();
  const account = await db.insertOne('service_2fa_accounts', {
    userId: await db.toRef(user.id),
    serviceName: data.serviceName,
    secretKey: data.secretKey,
    backupCodes: data.backupCodes || null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  return ok(account, 201);
});
