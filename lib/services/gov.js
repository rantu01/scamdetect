// Government Service Application Tracker - Authenticated service
// Users track government application reference numbers and statuses.

import * as db from '@/lib/db';
import { errors } from '@/lib/errors';
import { strictObject } from '@/lib/validate';
import { z } from 'zod';

export const govSchema = strictObject({
  serviceType: z.enum([
    'nid', 'passport', 'birth_certificate', 'land_mutation', 'e_tin',
    'driving_license', 'trade_license', 'e_passport', 'other',
  ]),
  referenceNumber: z.string().trim().min(1, 'Reference number is required').max(100),
  status: z.enum(['pending', 'approved', 'rejected', 'needs_documents']),
  appliedDate: z.string().datetime('Valid application date is required'),
  office: z.string().trim().max(100).optional(),
  nextCheckDate: z.string().datetime().optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const GOV_PORTALS = {
  nid: 'https://ecs.nidwings.gov.bd/',
  passport: 'https://www.dipp.gov.bd/',
  birth_certificate: 'https://brs.gov.bd/',
  land_mutation: 'https://ebhumi.gov.bd/',
  e_tin: 'https://enreg.tax.gov.bd/',
  driving_license: 'https://brta.gov.bd/',
  trade_license: 'https://citycorporation.gov.bd/',
  e_passport: 'https://www.dipp.gov.bd/',
  other: '#',
};

export async function listGovApps(userId) {
  const ownerId = await db.toRef(userId);
  return db.findMany('service_gov_apps', {
    filter: { userId: ownerId },
    sort: { nextCheckDate: 1 },
  });
}

export async function createGovApp(userId, data) {
  const ownerId = await db.toRef(userId);
  return db.insertOne('service_gov_apps', {
    userId: ownerId,
    ...data,
    appliedDate: new Date(data.appliedDate),
    nextCheckDate: data.nextCheckDate ? new Date(data.nextCheckDate) : null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

export async function updateGovApp(userId, appId, data) {
  const ownerId = await db.toRef(userId);
  const app = await db.findOne('service_gov_apps', { _id: appId, userId: ownerId });
  if (!app) throw errors.notFound();
  return db.updateOne('service_gov_apps', { _id: appId }, {
    $set: { ...data, updatedAt: new Date() },
  });
}

export async function deleteGovApp(userId, appId) {
  const ownerId = await db.toRef(userId);
  const app = await db.findOne('service_gov_apps', { _id: appId, userId: ownerId });
  if (!app) throw errors.notFound();
  return db.deleteOne('service_gov_apps', { _id: appId });
}

export async function getGovSummary(userId) {
  const ownerId = await db.toRef(userId);
  const apps = await db.findMany('service_gov_apps', {
    filter: { userId: ownerId },
    sort: { nextCheckDate: 1 },
  });
  const byStatus = {};
  for (const app of apps) {
    byStatus[app.status] = (byStatus[app.status] || 0) + 1;
  }
  const pending = apps.filter((a) => a.status === 'pending').length;
  const needsDocs = apps.filter((a) => a.status === 'needs_documents').length;
  return { total: apps.length, byStatus, pending, needsDocs };
}
