import * as db from './db';
import { errors } from './errors';
import { getOwnedAnalysis } from './analysis/store';
import { getReport } from './reports';

export const SAVED_TYPES = new Set(['analysis', 'report', 'intel']);

export async function listSaved(userId, page = 1, limit = 20) {
  const filter = { userId: await db.toRef(userId) };
  const [items, total] = await Promise.all([
    db.findMany('saved_threats', { filter, sort: { createdAt: -1 }, skip: (page - 1) * limit, limit }),
    db.count('saved_threats', filter),
  ]);
  return { items, page, limit, total };
}

export async function addSaved(userId, user, data) {
  if (!SAVED_TYPES.has(data.targetType)) throw errors.badRequest('Invalid saved item type');
  if (data.targetType === 'analysis') {
    const analysis = await getOwnedAnalysis(data.targetId, user);
    if (!analysis) throw errors.notFound();
  }
  if (data.targetType === 'report') {
    await getReport(data.targetId, user);
  }
  const ownerId = await db.toRef(userId);
  const existing = await db.findOne('saved_threats', {
    userId: ownerId, targetType: data.targetType, targetId: data.targetId,
  });
  if (existing) return existing;
  return db.insertOne('saved_threats', {
    userId: ownerId,
    targetType: data.targetType,
    targetId: data.targetId,
    note: data.note || null,
    createdAt: new Date(),
  });
}

export async function removeSaved(userId, targetType, targetId) {
  const ownerId = await db.toRef(userId);
  return db.deleteOne('saved_threats', { userId: ownerId, targetType, targetId });
}
