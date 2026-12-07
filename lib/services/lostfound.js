// Lost & Found Community Board - Authenticated service
// Users post lost/found items and others can claim them.

import * as db from '@/lib/db';
import { errors } from '@/lib/errors';
import { strictObject } from '@/lib/validate';
import { z } from 'zod';

export const itemSchema = strictObject({
  type: z.enum(['lost', 'found']),
  category: z.enum(['phone', 'wallet', 'documents', 'keys', 'bag', 'jewelry', 'electronics', 'other']),
  title: z.string().trim().min(1, 'Title is required').max(140),
  description: z.string().trim().min(1, 'Description is required').max(2000),
  location: z.string().trim().min(1, 'Location is required').max(200),
  date: z.string().datetime('Valid date is required'),
  contact: z.string().trim().min(1, 'Contact info is required').max(200),
  imageUrl: z.string().url().optional().or(z.literal('')),
  isResolved: z.boolean().default(false),
});

export async function listItems(userId) {
  const ownerId = await db.toRef(userId);
  return db.findMany('service_lostfound_items', {
    filter: { userId: ownerId },
    sort: { createdAt: -1 },
  });
}

export async function listAllItems() {
  return db.findMany('service_lostfound_items', {
    filter: { isResolved: false },
    sort: { createdAt: -1 },
  });
}

export async function createItem(userId, data) {
  const ownerId = await db.toRef(userId);
  return db.insertOne('service_lostfound_items', {
    userId: ownerId,
    ...data,
    imageUrl: data.imageUrl || null,
    isResolved: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

export async function updateItem(userId, itemId, data) {
  const ownerId = await db.toRef(userId);
  const item = await db.findOne('service_lostfound_items', { _id: itemId, userId: ownerId });
  if (!item) throw errors.notFound();
  return db.updateOne('service_lostfound_items', { _id: itemId }, {
    $set: { ...data, updatedAt: new Date() },
  });
}

export async function deleteItem(userId, itemId) {
  const ownerId = await db.toRef(userId);
  const item = await db.findOne('service_lostfound_items', { _id: itemId, userId: ownerId });
  if (!item) throw errors.notFound();
  return db.deleteOne('service_lostfound_items', { _id: itemId });
}

export async function markResolved(userId, itemId) {
  const ownerId = await db.toRef(userId);
  const item = await db.findOne('service_lostfound_items', { _id: itemId, userId: ownerId });
  if (!item) throw errors.notFound();
  return db.updateOne('service_lostfound_items', { _id: itemId }, {
    $set: { isResolved: true, updatedAt: new Date() },
  });
}

export async function getLostFoundSummary(userId) {
  const ownerId = await db.toRef(userId);
  const items = await db.findMany('service_lostfound_items', {
    filter: { userId: ownerId },
    sort: { createdAt: -1 },
  });
  const total = items.length;
  const resolved = items.filter((i) => i.isResolved).length;
  const pending = total - resolved;
  return { total, resolved, pending };
}
