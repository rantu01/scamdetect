import { withErrorHandling, ok, errors } from '@/lib/errors';
import { requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { parseJson } from '@/lib/validate';
import { itemSchema } from '@/lib/services/lostfound';
import {
  listItems, listAllItems, createItem, updateItem, deleteItem, markResolved,
  getLostFoundSummary,
} from '@/lib/services/lostfound';

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:lostfound:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') || 'mine';

  if (type === 'all') {
    const items = await listAllItems();
    return ok(items);
  }

  const { user } = await requireAuth(request);
  const summary = searchParams.get('summary') === 'true';
  if (summary) {
    const data = await getLostFoundSummary(user.id);
    return ok(data);
  }
  const items = await listItems(user.id);
  return ok(items);
});

export const POST = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:lostfound:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const data = await parseJson(request, itemSchema);
  const item = await createItem(user.id, data);
  return ok(item, 201);
});

export const PUT = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:lostfound:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const action = searchParams.get('action');
  if (!id) throw errors.badRequest('Item ID is required');

  if (action === 'resolve') {
    const result = await markResolved(user.id, id);
    return ok(result);
  }

  const data = await parseJson(request, itemSchema);
  const result = await updateItem(user.id, id, data);
  return ok(result);
});

export const DELETE = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:lostfound:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) throw errors.badRequest('Item ID is required');
  const result = await deleteItem(user.id, id);
  return ok(result);
});
