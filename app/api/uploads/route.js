import { ok, withErrorHandling, errors } from '@/lib/errors';
import { assertSameOrigin, requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { saveUpload } from '@/lib/uploads';

export const POST = withErrorHandling(async (request) => {
  assertSameOrigin(request);
  const limit = checkRateLimit(`upload:${clientKey(request)}`, { windowMs: 60_000, max: 10 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!file || typeof file.arrayBuffer !== 'function') throw errors.badRequest('Select an image file');
  const buffer = Buffer.from(await file.arrayBuffer());
  const upload = await saveUpload({ buffer, mime: file.type, userId: user.id, purpose: 'evidence' });
  return ok({ id: upload.id, filename: upload.filename }, 201);
});
