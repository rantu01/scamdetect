import * as db from '@/lib/db';
import { registerSchema } from '@/lib/schemas';
import { parseJson } from '@/lib/validate';
import { ok, withErrorHandling, errors } from '@/lib/errors';
import {
  assertSameOrigin,
  createSession,
  hashPassword,
  publicUser,
  setSessionCookie,
} from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { auditRequest } from '@/lib/audit';

export const POST = withErrorHandling(async (request) => {
  assertSameOrigin(request);
  const limit = checkRateLimit(`register:${clientKey(request)}`, { windowMs: 600_000, max: 10 });
  if (!limit.allowed) throw errors.tooMany();

  const { name, email, password } = await parseJson(request, registerSchema);
  const existing = await db.findOne('users', { email });
  if (existing) throw errors.conflict('An account with this email already exists');

  const passwordHash = await hashPassword(password);
  const user = await db.insertOne('users', {
    name,
    email,
    passwordHash,
    role: 'user',
    status: 'active',
    preferences: { language: 'en', theme: 'dark', reducedMotion: false },
    createdAt: new Date(),
    updatedAt: new Date(),
    lastLoginAt: null,
  });

  const token = await createSession(user.id, user.role);
  await auditRequest(request, {
    actorId: user.id,
    action: 'auth.register',
    targetType: 'user',
    targetId: user.id,
    metadata: { method: 'password' },
  });

  const response = ok({ user: publicUser(user) }, 201);
  return setSessionCookie(response, token);
});
