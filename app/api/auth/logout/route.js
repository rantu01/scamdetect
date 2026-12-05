import { ok, withErrorHandling } from '@/lib/errors';
import { assertSameOrigin, clearSessionCookie, getSessionFromRequest, revokeSession } from '@/lib/auth';
import { auditRequest } from '@/lib/audit';

export const POST = withErrorHandling(async (request) => {
  assertSameOrigin(request);
  const context = await getSessionFromRequest(request);
  if (context) {
    await revokeSession(context.token);
    await auditRequest(request, {
      actorId: context.user.id,
      action: 'auth.logout',
      targetType: 'session',
      targetId: context.session.id,
    });
  }
  const response = ok({ signedOut: true });
  return clearSessionCookie(response);
});
