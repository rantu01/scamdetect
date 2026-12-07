// Job Application Tracker - Authenticated service
// Users log job applications and track follow-ups.

import * as db from '@/lib/db';
import { errors } from '@/lib/errors';
import { strictObject } from '@/lib/validate';
import { z } from 'zod';

export const jobSchema = strictObject({
  company: z.string().trim().min(1, 'Company name is required').max(100),
  position: z.string().trim().min(1, 'Position is required').max(100),
  status: z.enum(['applied', 'interviewing', 'offer', 'rejected', 'withdrawn']),
  appliedDate: z.string().datetime('Valid application date is required'),
  followUpDate: z.string().datetime().optional(),
  contactPerson: z.string().trim().max(100).optional(),
  contactEmail: z.string().email().max(254).optional().or(z.literal('')),
  notes: z.string().trim().max(2000).optional(),
  salary: z.string().trim().max(100).optional(),
  location: z.string().trim().max(100).optional(),
});

export async function listJobs(userId) {
  const ownerId = await db.toRef(userId);
  return db.findMany('service_jobs', {
    filter: { userId: ownerId },
    sort: { appliedDate: -1 },
  });
}

export async function createJob(userId, data) {
  const ownerId = await db.toRef(userId);
  return db.insertOne('service_jobs', {
    userId: ownerId,
    ...data,
    contactEmail: data.contactEmail || null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

export async function updateJob(userId, jobId, data) {
  const ownerId = await db.toRef(userId);
  const job = await db.findOne('service_jobs', { _id: jobId, userId: ownerId });
  if (!job) throw errors.notFound();
  return db.updateOne('service_jobs', { _id: jobId }, {
    $set: { ...data, updatedAt: new Date() },
  });
}

export async function deleteJob(userId, jobId) {
  const ownerId = await db.toRef(userId);
  const job = await db.findOne('service_jobs', { _id: jobId, userId: ownerId });
  if (!job) throw errors.notFound();
  return db.deleteOne('service_jobs', { _id: jobId });
}

export async function getJobsSummary(userId) {
  const ownerId = await db.toRef(userId);
  const jobs = await db.findMany('service_jobs', {
    filter: { userId: ownerId },
    sort: { appliedDate: -1 },
  });
  const byStatus = {};
  for (const job of jobs) {
    byStatus[job.status] = (byStatus[job.status] || 0) + 1;
  }
  return { total: jobs.length, byStatus, jobs };
}
