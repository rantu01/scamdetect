import bcrypt from 'bcryptjs';
import * as db from '@/lib/db';
import { loginSchema } from '@/lib/schemas';
import { parseJson } from '@/lib/validate';
import { ok, withErrorHandling, errors } from '@/lib/errors';
import {
  assertSameOrigin,
  createSession,
  hashIdentifier,
  publicUser,
  setSessionCookie,
  verifyPassword,
} from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { auditRequest } from '@/lib/audit';

// Equalize response timing for unknown-email attempts.
let dummyHashPromise;
function dummyHash() {
  if (!dummyHashPromise) dummyHashPromise = bcrypt.hash('timing-equalization-value', 12);
  return dummyHashPromise;
}

export const POST = withErrorHandling(async (request) => {
  assertSameOrigin(request);
  const limit = checkRateLimit(`login:${clientKey(request)}`, { windowMs: 900_000, max: 10 });
  if (!limit.allowed) throw errors.tooMany();

  const { email, password } = await parseJson(request, loginSchema);
  const user = await db.findOne('users', { email });

  if (!user) {
    await verifyPassword(password, await dummyHash());
    await auditRequest(request, {
      action: 'auth.login_failed',
      targetType: 'user',
      metadata: { reason: 'unknown_email', emailHash: hashIdentifier(email) },
    });
    throw errors.unauthorized();
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid || user.status !== 'active') {
    await auditRequest(request, {
      actorId: user.id,
      action: 'auth.login_failed',
      targetType: 'user',
      targetId: user.id,
      metadata: { reason: valid ? 'suspended' : 'bad_password' },
    });
    throw errors.unauthorized();
  }

  const token = await createSession(user.id, user.role);
  await db.updateOne('users', { _id: user.id }, { $set: { lastLoginAt: new Date(), updatedAt: new Date() } });
  await auditRequest(request, {
    actorId: user.id,
    action: 'auth.login',
    targetType: 'user',
    targetId: user.id,
    metadata: { method: 'password' },
  });

  const response = ok({ user: publicUser(user) });
  return setSessionCookie(response, token);
});
