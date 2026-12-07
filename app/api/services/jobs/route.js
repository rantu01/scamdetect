import { withErrorHandling, ok, errors } from '@/lib/errors';
import { requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { parseJson } from '@/lib/validate';
import { jobSchema } from '@/lib/services/jobs';
import {
  listJobs, createJob, updateJob, deleteJob, getJobsSummary,
} from '@/lib/services/jobs';

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:jobs:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const summary = searchParams.get('summary') === 'true';
  if (summary) {
    const data = await getJobsSummary(user.id);
    return ok(data);
  }
  const items = await listJobs(user.id);
  return ok(items);
});

export const POST = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:jobs:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const data = await parseJson(request, jobSchema);
  const job = await createJob(user.id, data);
  return ok(job, 201);
});

export const PUT = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:jobs:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) throw errors.badRequest('Job ID is required');
  const data = await parseJson(request, jobSchema);
  const result = await updateJob(user.id, id, data);
  return ok(result);
});

export const DELETE = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:jobs:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) throw errors.badRequest('Job ID is required');
  const result = await deleteJob(user.id, id);
  return ok(result);
});
