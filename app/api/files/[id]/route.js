import { requireAuth } from '@/lib/auth';
import { requireObjectId } from '@/lib/validate';
import { withErrorHandling, errors, withSecurityHeaders } from '@/lib/errors';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { readUpload } from '@/lib/uploads';

export const GET = withErrorHandling(async (request, context) => {
  const limit = checkRateLimit(`file:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { id } = await context.params;
  requireObjectId(id, 'file id');
  const { record, buffer } = await readUpload(id, user);
  const response = new Response(new Uint8Array(buffer), {
    headers: {
      'Content-Type': record.mime,
      'Content-Disposition': 'inline',
      'Cache-Control': 'private, no-store',
    },
  });
  return withSecurityHeaders(response);
});
