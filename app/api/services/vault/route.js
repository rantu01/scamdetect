import { withErrorHandling, ok, errors } from '@/lib/errors';
import { requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { parseJson } from '@/lib/validate';
import { documentSchema } from '@/lib/services/vault';
import {
  listDocuments, createDocument, deleteDocument, getDocument, getVaultSummary,
} from '@/lib/services/vault';

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:vault:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const summary = searchParams.get('summary') === 'true';

  if (summary) {
    const data = await getVaultSummary(user.id);
    return ok(data);
  }

  if (id) {
    const doc = await getDocument(user.id, id);
    return ok(doc);
  }

  const documents = await listDocuments(user.id);
  return ok(documents);
});

export const POST = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:vault:${clientKey(request)}`, { windowMs: 60_000, max: 20 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const data = await parseJson(request, documentSchema);
  const doc = await createDocument(user.id, data);
  return ok(doc, 201);
});

export const DELETE = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:vault:${clientKey(request)}`, { windowMs: 60_000, max: 20 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) throw errors.badRequest('Document ID is required');
  const result = await deleteDocument(user.id, id);
  return ok(result);
});
