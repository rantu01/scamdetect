import { withErrorHandling, ok, errors } from '@/lib/errors';
import { requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { parseJson } from '@/lib/validate';
import { govSchema } from '@/lib/services/gov';
import {
  listGovApps, createGovApp, updateGovApp, deleteGovApp, getGovSummary,
} from '@/lib/services/gov';

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:gov:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const summary = searchParams.get('summary') === 'true';
  if (summary) {
    const data = await getGovSummary(user.id);
    return ok(data);
  }
  const items = await listGovApps(user.id);
  return ok(items);
});

export const POST = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:gov:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const data = await parseJson(request, govSchema);
  const app = await createGovApp(user.id, data);
  return ok(app, 201);
});

export const PUT = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:gov:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) throw errors.badRequest('Application ID is required');
  const data = await parseJson(request, govSchema);
  const result = await updateGovApp(user.id, id, data);
  return ok(result);
});

export const DELETE = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:gov:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) throw errors.badRequest('Application ID is required');
  const result = await deleteGovApp(user.id, id);
  return ok(result);
});
