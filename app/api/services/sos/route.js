import { withErrorHandling, ok, errors } from '@/lib/errors';
import { requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { parseJson } from '@/lib/validate';
import { contactSchema } from '@/lib/services/sos';
import { z } from 'zod';
import {
  listContacts, createContact, deleteContact, logSOS, getSOSLogs,
} from '@/lib/services/sos';

const sosLogSchema = z.object({
  location: z.string().max(500).nullable().optional(),
  message: z.string().trim().max(500).optional(),
  latitude: z.number().finite().min(-90).max(90).nullable().optional(),
  longitude: z.number().finite().min(-180).max(180).nullable().optional(),
  sentTo: z.array(z.string().max(30)).max(20).optional(),
}).strict();

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:sos:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') || 'contacts';

  if (type === 'logs') {
    const logs = await getSOSLogs(user.id);
    return ok(logs);
  }

  const contacts = await listContacts(user.id);
  return ok(contacts);
});

export const POST = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:sos:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') || 'contact';

  if (type === 'sos') {
    const data = await parseJson(request, sosLogSchema);
    const log = await logSOS(user.id, data);
    return ok(log, 201);
  }

  const data = await parseJson(request, contactSchema);
  const contact = await createContact(user.id, data);
  return ok(contact, 201);
});

export const DELETE = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:sos:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request);
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) throw errors.badRequest('Contact ID is required');
  const result = await deleteContact(user.id, id);
  return ok(result);
});
