// Emergency SOS Alert System - Authenticated service
// Users set up emergency contacts and can trigger SOS alerts.

import * as db from '@/lib/db';
import { errors } from '@/lib/errors';
import { strictObject } from '@/lib/validate';
import { z } from 'zod';

export const contactSchema = strictObject({
  name: z.string().trim().min(1, 'Contact name is required').max(100),
  phone: z.string().trim().min(1, 'Phone number is required').max(30),
  relationship: z.string().trim().max(50).optional(),
  isPrimary: z.boolean().default(false),
});

export async function listContacts(userId) {
  const ownerId = await db.toRef(userId);
  return db.findMany('service_sos_contacts', {
    filter: { userId: ownerId },
    sort: { isPrimary: -1, createdAt: 1 },
  });
}

export async function createContact(userId, data) {
  const ownerId = await db.toRef(userId);
  // If setting as primary, unset others
  if (data.isPrimary) {
    await db.updateMany('service_sos_contacts', { userId: ownerId }, { $set: { isPrimary: false } });
  }
  return db.insertOne('service_sos_contacts', {
    userId: ownerId,
    ...data,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

export async function deleteContact(userId, contactId) {
  const ownerId = await db.toRef(userId);
  const contact = await db.findOne('service_sos_contacts', { _id: contactId, userId: ownerId });
  if (!contact) throw errors.notFound();
  return db.deleteOne('service_sos_contacts', { _id: contactId });
}

export async function logSOS(userId, data) {
  const ownerId = await db.toRef(userId);
  return db.insertOne('service_sos_logs', {
    userId: ownerId,
    location: data.location || null,
    message: data.message || 'Emergency SOS alert from ScamShield',
    latitude: data.latitude || null,
    longitude: data.longitude || null,
    sentTo: data.sentTo || [],
    createdAt: new Date(),
  });
}

export async function getSOSLogs(userId) {
  const ownerId = await db.toRef(userId);
  return db.findMany('service_sos_logs', {
    filter: { userId: ownerId },
    sort: { createdAt: -1 },
    limit: 50,
  });
}

export const EMERGENCY_SERVICES = [
  { name: 'Police', phone: '999', type: 'police', description: 'Bangladesh Police Emergency' },
  { name: 'Fire Service', phone: '999', type: 'fire', description: 'Fire Service & Civil Defence' },
  { name: 'Ambulance', phone: '999', type: 'medical', description: 'National Ambulance Service' },
  { name: 'Cyber Crime Unit', phone: '+880-2-22338701', type: 'cyber', description: 'Bangladesh Cyber Crime Unit' },
  { name: 'CIRT', phone: '+880-2-9558982', type: 'cyber', description: 'Bangladesh Computer Incident Response Team' },
];
