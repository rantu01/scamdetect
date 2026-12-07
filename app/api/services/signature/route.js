import { withErrorHandling, ok, errors } from '@/lib/errors';
import { requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { parseJson } from '@/lib/validate';
import { signatureSchema } from '@/lib/services/signature';
import {
  listSignatures, createSignature, deleteSignature, verifySignature, getSignatureSummary,
} from '@/lib/services/signature';
import * as db from '@/lib/db';

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:signature:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const summary = searchParams.get('summary') === 'true';
  const verify = searchParams.get('verify') === 'true';

  if (verify && id) {
    const data = await verifySignature(id);
    return ok(data);
  }

  if (summary) {
    const { user } = await requireAuth(request);
    const data = await getSignatureSummary(user.id);
    return ok(data);
  }

  const { user } = await requireAuth(request);
  if (id) {
    const ownerId = await db.toRef(user.id);
    const sig = await db.findOne('service_signatures', { _id: id, userId: ownerId });
    if (!sig) throw errors.notFound();
    return ok(sig);
  }
  const signatures = await listSignatures(user.id);
  return ok(signatures);
});

export const POST = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:signature:${clientKey(request)}`, { windowMs: 60_000, max: 20 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const data = await parseJson(request, signatureSchema);
  const sig = await createSignature(user.id, data);
  return ok(sig, 201);
});

export const DELETE = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:signature:${clientKey(request)}`, { windowMs: 60_000, max: 20 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) throw errors.badRequest('Signature ID is required');
  const result = await deleteSignature(user.id, id);
  return ok(result);
});
