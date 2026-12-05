import * as db from './db';
import { hashIdentifier } from './auth';

export function requestIpHash(request) {
  const forwarded = request.headers?.get?.('x-forwarded-for');
  const ip = forwarded?.split(',')[0]?.trim()
    || request.headers?.get?.('x-real-ip')
    || 'local';
  return hashIdentifier(ip);
}

export async function appendAudit({
  actorId = null,
  action,
  targetType = null,
  targetId = null,
  metadata = {},
  ipHash = null,
}) {
  const resolvedActorId = actorId ? await db.toRef(actorId) : null;
  await db.insertOne('audit_logs', {
    actorId: resolvedActorId,
    action,
    targetType,
    targetId: targetId ? String(targetId) : null,
    metadata,
    ipHash,
    createdAt: new Date(),
  });
}

export async function auditRequest(request, options) {
  await appendAudit({ ...options, ipHash: requestIpHash(request) });
}
