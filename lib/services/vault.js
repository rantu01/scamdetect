// Encrypted Digital Document Vault - Authenticated service
// Users store encrypted document references. Encryption happens client-side;
// server stores only metadata and encrypted content references.

import * as db from '@/lib/db';
import { errors } from '@/lib/errors';
import { strictObject } from '@/lib/validate';
import { z } from 'zod';

export const documentSchema = strictObject({
  title: z.string().trim().min(1, 'Document title is required').max(140),
  category: z.enum(['id', 'education', 'property', 'medical', 'financial', 'legal', 'other']),
  fileName: z.string().trim().min(1, 'File name is required').max(200),
  fileSize: z.number().positive().max(10 * 1024 * 1024, 'File too large (max 10 MB)'),
  encryptedKey: z.string().trim().min(1, 'Encryption key is required'),
  iv: z.string().trim().min(1, 'Initialization vector is required'),
  storagePath: z.string().trim().min(1, 'Storage path is required'),
});

export async function listDocuments(userId) {
  const ownerId = await db.toRef(userId);
  return db.findMany('service_vault_documents', {
    filter: { userId: ownerId },
    sort: { createdAt: -1 },
  });
}

export async function createDocument(userId, data) {
  const ownerId = await db.toRef(userId);
  return db.insertOne('service_vault_documents', {
    userId: ownerId,
    ...data,
    fileSize: Number(data.fileSize),
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

export async function deleteDocument(userId, documentId) {
  const ownerId = await db.toRef(userId);
  const doc = await db.findOne('service_vault_documents', { _id: documentId, userId: ownerId });
  if (!doc) throw errors.notFound();
  return db.deleteOne('service_vault_documents', { _id: documentId });
}

export async function getDocument(userId, documentId) {
  const ownerId = await db.toRef(userId);
  const doc = await db.findOne('service_vault_documents', { _id: documentId, userId: ownerId });
  if (!doc) throw errors.notFound();
  return doc;
}

export async function getVaultSummary(userId) {
  const ownerId = await db.toRef(userId);
  const docs = await db.findMany('service_vault_documents', {
    filter: { userId: ownerId },
    sort: { createdAt: -1 },
  });
  const totalSize = docs.reduce((sum, d) => sum + (d.fileSize || 0), 0);
  const byCategory = {};
  for (const doc of docs) {
    byCategory[doc.category] = (byCategory[doc.category] || 0) + 1;
  }
  return { total: docs.length, totalSize, byCategory, documents: docs };
}
