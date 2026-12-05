import { createHash } from 'node:crypto';
import { z } from 'zod';
import * as db from './db';
import { strictObject } from './validate';
import { errors } from './errors';
import { hashIdentifier } from './auth';
import { normalizeUrl } from './analysis/url';

export const REPORT_STATUSES = ['pending', 'under_investigation', 'verified', 'rejected', 'resolved'];
const CATEGORIES = [
  'phishing', 'fake_job_offer', 'investment_scam', 'financial_fraud', 'fake_giveaway',
  'impersonation', 'otp_theft', 'suspicious_payment', 'fake_ecommerce',
  'social_engineering', 'suspicious_website', 'other_suspicious_activity',
];

export const reportSchema = strictObject({
  title: z.string().trim().min(5).max(140),
  description: z.string().trim().min(20).max(8000),
  category: z.enum(CATEGORIES),
  phone: z.string().trim().max(30).optional(),
  website: z.string().trim().max(2048).optional(),
  socialProfile: z.string().trim().url().max(2048).optional(),
  incidentDate: z.string().trim().date().optional(),
  region: z.string().trim().max(100).optional(),
  evidenceIds: z.array(z.string().regex(/^[a-f0-9]{24}$/i)).max(5).optional(),
});

export const reportPatchSchema = strictObject({
  title: z.string().trim().min(5).max(140).optional(),
  description: z.string().trim().min(20).max(8000).optional(),
  region: z.string().trim().max(100).optional(),
  appeal: z.string().trim().min(10).max(2000).optional(),
}).refine((value) => Object.keys(value).length > 0, 'No changes supplied');

export const reviewReportSchema = strictObject({
  status: z.enum(['under_investigation', 'verified', 'rejected', 'resolved']),
  moderatorNotes: z.string().trim().max(2000).optional(),
}).refine((value) => value.status !== 'rejected' || value.moderatorNotes, 'Rejected reports require moderator notes');

export async function reviewReport(id, moderator, data) {
  const report = await db.findOne('scam_reports', { _id: id });
  if (!report) throw errors.notFound();
  if (!['pending', 'under_investigation'].includes(report.status)) {
    throw errors.conflict('This report is no longer open for review');
  }
  const previousStatus = report.status;
  const reviewedBy = await db.toRef(moderator.id);
  const moderatorId = await db.toRef(moderator.id);
  await db.updateOne('scam_reports', { _id: id }, {
    $set: {
      status: data.status,
      moderatorNotes: data.moderatorNotes || null,
      reviewedBy,
      reviewedAt: new Date(),
      updatedAt: new Date(),
    },
  });
  await db.insertOne('moderation_logs', {
    reportId: id,
    reporterId: report.reporterId,
    moderatorId,
    previousStatus,
    newStatus: data.status,
    notes: data.moderatorNotes || null,
    createdAt: new Date(),
  });
  return db.findOne('scam_reports', { _id: id });
}

export function fingerprintFor(data) {
  const normalized = [
    data.title.trim().toLowerCase().replace(/\s+/g, ' '),
    data.description.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 500),
    data.website ? normalizeDomain(data.website) : '',
    data.phone ? hashIdentifier(data.phone) : '',
  ].join('|');
  return createHash('sha256').update(normalized).digest('hex');
}

function normalizeDomain(value) {
  try {
    return normalizeUrl(value).host;
  } catch {
    return String(value).trim().toLowerCase().slice(0, 200);
  }
}

export async function createReport(userId, data) {
  const fingerprint = fingerprintFor(data);
  const existing = await db.findOne('scam_reports', { fingerprint });
  if (existing) {
    return { duplicate: true, report: existing, existingId: existing.id };
  }

  const reporterId = await db.toRef(userId);
  const report = await db.insertOne('scam_reports', {
    reporterId,
    title: data.title,
    description: data.description,
    category: data.category,
    phoneHash: data.phone ? hashIdentifier(data.phone) : null,
    website: data.website ? normalizeDomain(data.website) : null,
    socialProfile: data.socialProfile || null,
    incidentDate: data.incidentDate ? new Date(data.incidentDate) : null,
    region: data.region || null,
    evidenceIds: data.evidenceIds || [],
    status: 'pending',
    fingerprint,
    duplicateOf: null,
    moderationNotes: [],
    reviewedBy: null,
    reviewedAt: null,
    appeal: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  return { duplicate: false, report };
}

export function publicReport(report) {
  return {
    id: report.id,
    title: report.title,
    description: report.description,
    category: report.category,
    website: report.website || null,
    socialProfile: report.socialProfile || null,
    incidentDate: report.incidentDate || null,
    region: report.region || null,
    evidenceIds: report.evidenceIds || [],
    status: report.status,
    duplicateOf: report.duplicateOf || null,
    moderatorNotes: report.moderatorNotes || null,
    reviewedAt: report.reviewedAt || null,
    reviewerId: report.reviewedBy ? String(report.reviewedBy) : null,
    appeal: report.appeal || null,
    reporterId: String(report.reporterId),
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
  };
}

export async function listReports({ user, filters = {}, page = 1, limit = 20 }) {
  const filter = { ...filters };
  if (user.role !== 'moderator' && user.role !== 'admin') filter.reporterId = await db.toRef(user.id);
  const status = filter.status;
  if (status && !REPORT_STATUSES.includes(status)) delete filter.status;
  const query = filter.q?.trim().slice(0, 120);
  delete filter.q;
  if (query) {
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { title: { $regex: escaped, $options: 'i' } },
      { description: { $regex: escaped, $options: 'i' } },
    ];
  }
  const [items, total] = await Promise.all([
    db.findMany('scam_reports', { filter, sort: { createdAt: -1 }, skip: (page - 1) * limit, limit }),
    db.count('scam_reports', filter),
  ]);
  return { items: items.map(publicReport), page, limit, total };
}

export async function getReport(id, user) {
  const report = await db.findOne('scam_reports', { _id: id });
  if (!report) throw errors.notFound();
  const isOwner = String(report.reporterId) === String(user.id);
  const isStaff = user.role === 'moderator' || user.role === 'admin';
  if (!isOwner && !isStaff) throw errors.notFound();
  return report;
}

export async function updateReport(id, user, patch) {
  const report = await getReport(id, user);
  const isOwner = String(report.reporterId) === String(user.id);
  if (!isOwner) throw errors.forbidden();
  if (!['pending', 'under_investigation'].includes(report.status)) {
    throw errors.conflict('This report can no longer be edited');
  }
  if (patch.appeal && report.status !== 'rejected') {
    throw errors.badRequest('Appeals can only be added to rejected reports');
  }
  const allowed = {};
  for (const key of ['title', 'description', 'region', 'appeal']) {
    if (patch[key] !== undefined) allowed[key] = patch[key];
  }
  await db.updateOne('scam_reports', { _id: id }, { $set: { ...allowed, updatedAt: new Date() } });
  return db.findOne('scam_reports', { _id: id });
}
