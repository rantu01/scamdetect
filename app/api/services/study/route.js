import { z } from 'zod';
import { withErrorHandling, ok, errors } from '@/lib/errors';
import { requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { parseJson } from '@/lib/validate';
import { subjectSchema, topicSchema } from '@/lib/services/study';
import {
  listSubjects, createSubject, deleteSubject, listTopics, createTopic,
  toggleTopic, deleteTopic, getStudySummary,
} from '@/lib/services/study';

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:study:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') || 'subjects';
  const id = searchParams.get('id');
  const summary = searchParams.get('summary') === 'true';

  if (summary) {
    const data = await getStudySummary(user.id);
    return ok(data);
  }

  if (type === 'topics' && id) {
    const topics = await listTopics(id);
    return ok(topics);
  }

  const subjects = await listSubjects(user.id);
  return ok(subjects);
});

export const POST = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:study:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') || 'subject';

  if (type === 'topic') {
    const data = await parseJson(request, topicSchema);
    const topic = await createTopic(data.subjectId, data);
    return ok(topic, 201);
  }

  const data = await parseJson(request, subjectSchema);
  const subject = await createSubject(user.id, data);
  return ok(subject, 201);
});

export const PUT = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:study:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  const id = searchParams.get('id');

  if (type === 'topic' && id) {
    const data = await parseJson(request, z.object({ isComplete: z.boolean() }));
    const result = await toggleTopic(id, data.isComplete);
    return ok(result);
  }

  throw errors.badRequest('Invalid update request');
});

export const DELETE = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:study:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  const id = searchParams.get('id');

  if (!id) throw errors.badRequest('ID is required');

  if (type === 'subject') {
    const result = await deleteSubject(user.id, id);
    return ok(result);
  }

  if (type === 'topic') {
    const result = await deleteTopic(id);
    return ok(result);
  }

  throw errors.badRequest('Invalid delete request');
});
