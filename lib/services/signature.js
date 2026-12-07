// Digital Signature & Document Signer - Authenticated service
// Users upload documents and apply digital signatures with timestamps.

import * as db from '@/lib/db';
import { errors } from '@/lib/errors';
import { strictObject } from '@/lib/validate';
import { z } from 'zod';

export const signatureSchema = strictObject({
  documentName: z.string().trim().min(1, 'Document name is required').max(200),
  documentUrl: z.string().trim().min(1, 'Document URL is required').max(500),
  signatureType: z.enum(['drawn', 'typed', 'uploaded']),
  signatureData: z.string().trim().min(1, 'Signature data is required'),
  signedByName: z.string().trim().min(1, 'Signed by name is required').max(100),
});

export async function listSignatures(userId) {
  const ownerId = await db.toRef(userId);
  return db.findMany('service_signatures', {
    filter: { userId: ownerId },
    sort: { createdAt: -1 },
  });
}

export async function createSignature(userId, data) {
  const ownerId = await db.toRef(userId);
  return db.insertOne('service_signatures', {
    userId: ownerId,
    ...data,
    signedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

export async function deleteSignature(userId, signatureId) {
  const ownerId = await db.toRef(userId);
  const sig = await db.findOne('service_signatures', { _id: signatureId, userId: ownerId });
  if (!sig) throw errors.notFound();
  return db.deleteOne('service_signatures', { _id: signatureId });
}

export async function verifySignature(signatureId) {
  const sig = await db.findOne('service_signatures', { _id: signatureId });
  if (!sig) throw errors.notFound();
  return {
    id: sig.id,
    documentName: sig.documentName,
    signedBy: sig.signedByName,
    signedAt: sig.signedAt,
    signatureType: sig.signatureType,
    isValid: true,
  };
}

export async function getSignatureSummary(userId) {
  const ownerId = await db.toRef(userId);
  const sigs = await db.findMany('service_signatures', {
    filter: { userId: ownerId },
    sort: { createdAt: -1 },
  });
  return { total: sigs.length, signatures: sigs };
}
