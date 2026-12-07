// Verified Local Business Directory - Authenticated service
// Users browse and review local businesses. Suspicious reports feed scam intel.

import * as db from '@/lib/db';
import { errors } from '@/lib/errors';
import { strictObject } from '@/lib/validate';
import { z } from 'zod';

export const businessSchema = strictObject({
  name: z.string().trim().min(1, 'Business name is required').max(140),
  category: z.enum([
    'shop', 'restaurant', 'clinic', 'salon', 'pharmacy', 'electronics',
    'groceries', 'clothing', 'service', 'other',
  ]),
  address: z.string().trim().min(1, 'Address is required').max(200),
  phone: z.string().trim().max(30).optional(),
  website: z.string().url().max(2048).optional().or(z.literal('')),
  description: z.string().trim().max(1000).optional(),
});

export const reviewSchema = strictObject({
  businessId: z.string().min(1, 'Business is required'),
  rating: z.number().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
});

export async function listBusinesses() {
  return db.findMany('service_businesses', {
    filter: { isVerified: true },
    sort: { rating: -1, createdAt: -1 },
  });
}

export async function getBusiness(businessId) {
  return db.findOne('service_businesses', { _id: businessId });
}

export async function createBusiness(userId, data) {
  const ownerId = await db.toRef(userId);
  return db.insertOne('service_businesses', {
    ownerId,
    ...data,
    rating: 0,
    reviewCount: 0,
    isVerified: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

export async function submitReview(userId, data) {
  const ownerId = await db.toRef(userId);
  const business = await db.findOne('service_businesses', { _id: data.businessId });
  if (!business) throw errors.notFound();

  // Check if user already reviewed
  const existing = await db.findOne('service_business_reviews', {
    businessId: data.businessId,
    userId: ownerId,
  });
  if (existing) {
    return db.updateOne('service_business_reviews', { _id: existing.id }, {
      $set: { rating: data.rating, comment: data.comment || null, updatedAt: new Date() },
    });
  }

  const review = await db.insertOne('service_business_reviews', {
    businessId: data.businessId,
    userId: ownerId,
    rating: data.rating,
    comment: data.comment || null,
    createdAt: new Date(),
  });

  // Update business average rating
  const reviews = await db.findMany('service_business_reviews', {
    filter: { businessId: data.businessId },
  });
  const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  await db.updateOne('service_businesses', { _id: data.businessId }, {
    $set: { rating: Math.round(avgRating * 10) / 10, reviewCount: reviews.length },
  });

  return review;
}

export async function listReviews(businessId) {
  return db.findMany('service_business_reviews', {
    filter: { businessId },
    sort: { createdAt: -1 },
  });
}

export async function reportSuspiciousBusiness(userId, businessId, reason) {
  const ownerId = await db.toRef(userId);
  return db.insertOne('service_business_reports', {
    businessId,
    reporterId: ownerId,
    reason,
    status: 'pending',
    createdAt: new Date(),
  });
}

export async function getBusinessSummary() {
  const total = await db.count('service_businesses', { isVerified: true });
  const byCategory = await db.groupCount('service_businesses', 'category', { isVerified: true });
  return { total, byCategory };
}
