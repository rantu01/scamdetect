import * as db from './db';
import { referencePatterns } from '@/data/reference-patterns';
import { errors } from './errors';
import { z } from 'zod';
import { strictObject } from './validate';
import { hashIdentifier } from './auth';

const CATEGORIES = new Set([
  'phishing', 'fake_job_offer', 'investment_scam', 'financial_fraud', 'fake_giveaway',
  'impersonation', 'otp_theft', 'suspicious_payment', 'fake_ecommerce',
  'social_engineering', 'suspicious_website', 'other_suspicious_activity',
]);

let seedingPromise = null;

export async function ensureReferencePatterns() {
  const marker = await db.findOne('system_settings', { key: 'seeded.reference_patterns.v1' });
  if (marker) return;

  if (!seedingPromise) {
    seedingPromise = (async () => {
      try {
        const again = await db.findOne('system_settings', { key: 'seeded.reference_patterns.v1' });
        if (again) return;

        for (const pattern of referencePatterns) {
          const existing = await db.findOne('threat_intelligence', { title: pattern.title, source: 'reference_pattern' });
          if (existing) continue;
          await db.insertOne('threat_intelligence', {
            type: 'pattern',
            title: pattern.title,
            titleBn: pattern.titleBn,
            category: pattern.category,
            summary: pattern.summary,
            summaryBn: pattern.summaryBn,
            source: 'reference_pattern',
            verificationStatus: 'reference',
            reliability: 'informational',
            moderatorNotes: 'Educational pattern reference. Not a verified incident or a community allegation.',
            tags: pattern.tags,
            dateReported: new Date(),
            dateReviewed: null,
            archivedAt: null,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
        try {
          await db.insertOne('system_settings', {
            key: 'seeded.reference_patterns.v1',
            value: { count: referencePatterns.length },
            updatedAt: new Date(),
          });
        } catch (error) {
          if (error?.code !== 11000) throw error;
        }
      } finally {
        seedingPromise = null;
      }
    })();
  }
  await seedingPromise;
}

export function publicThreat(record) {
  return {
    id: record.id,
    type: record.type,
    title: record.title,
    titleBn: record.titleBn || null,
    category: record.category,
    summary: record.summary,
    summaryBn: record.summaryBn || null,
    domain: record.domain || null,
    source: record.source,
    verificationStatus: record.verificationStatus,
    reliability: record.reliability || null,
    moderatorNotes: record.moderatorNotes || null,
    tags: record.tags || [],
    dateReported: record.dateReported,
    dateReviewed: record.dateReviewed || null,
  };
}

export async function listThreats({ params, page, limit }) {
  await ensureReferencePatterns();
  const filter = { $or: [{ archivedAt: null }, { archivedAt: { $exists: false } }] };
  const category = params.get('category');
  if (category && CATEGORIES.has(category)) filter.category = category;
  const status = params.get('verificationStatus');
  if (status && ['verified', 'reference', 'pending'].includes(status)) filter.verificationStatus = status;
  const query = params.get('q')?.trim().slice(0, 120);
  if (query) {
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { title: { $regex: escaped, $options: 'i' } },
      { summary: { $regex: escaped, $options: 'i' } },
      { tags: { $regex: escaped, $options: 'i' } },
      { domain: { $regex: escaped, $options: 'i' } },
    ];
  }

  const [items, total] = await Promise.all([
    db.findMany('threat_intelligence', { filter, sort: { dateReported: -1 }, skip: (page - 1) * limit, limit }),
    db.count('threat_intelligence', filter),
  ]);
  return { items: items.map(publicThreat), page, limit, total };
}

export async function getThreat(id) {
  await ensureReferencePatterns();
  const record = await db.findOne('threat_intelligence', { _id: id });
  if (!record || record.archivedAt) throw errors.notFound();
  return record;
}

export const reviewThreatSchema = strictObject({
  verificationStatus: z.enum(['verified', 'reference', 'pending']),
  reliability: z.enum(['informational', 'moderate', 'high']).optional(),
  moderatorNotes: z.string().trim().max(2000).optional(),
});

export async function reviewThreat(id, moderator, data) {
  await ensureReferencePatterns();
  const record = await db.findOne('threat_intelligence', { _id: id });
  if (!record || record.archivedAt) throw errors.notFound();
  const reviewedBy = await db.toRef(moderator.id);
  await db.updateOne('threat_intelligence', { _id: id }, {
    $set: {
      verificationStatus: data.verificationStatus,
      reliability: data.reliability || null,
      moderatorNotes: data.moderatorNotes || null,
      reviewedBy,
      dateReviewed: new Date(),
      updatedAt: new Date(),
    },
  });
  return db.findOne('threat_intelligence', { _id: id });
}

export async function archiveThreat(id, moderator) {
  await ensureReferencePatterns();
  const record = await db.findOne('threat_intelligence', { _id: id });
  if (!record || record.archivedAt) throw errors.notFound();
  await db.updateOne('threat_intelligence', { _id: id }, {
    $set: { archivedAt: new Date(), updatedAt: new Date() },
  });
  const moderatorId = await db.toRef(moderator.id);
  await db.insertOne('moderation_logs', {
    threatId: id,
    moderatorId,
    action: 'archive',
    createdAt: new Date(),
  });
  return { archived: true };
}

export async function listModerationLogs({ user, page = 1, limit = 20 }) {
  const filter = {};
  if (user.role !== 'admin') filter.moderatorId = await db.toRef(user.id);
  const [items, total] = await Promise.all([
    db.findMany('moderation_logs', { filter, sort: { createdAt: -1 }, skip: (page - 1) * limit, limit }),
    db.count('moderation_logs', filter),
  ]);
  return { items, page, limit, total };
}
