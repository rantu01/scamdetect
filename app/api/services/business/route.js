import { withErrorHandling, ok, errors } from '@/lib/errors';
import { requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { parseJson, strictObject } from '@/lib/validate';
import { businessSchema, reviewSchema } from '@/lib/services/business';
import { z } from 'zod';
import {
  listBusinesses, getBusiness, createBusiness, submitReview, listReviews,
  reportSuspiciousBusiness, getBusinessSummary,
} from '@/lib/services/business';

const reportSchema = strictObject({
  businessId: z.string().min(1),
  comment: z.string().trim().max(1000).optional(),
});

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:business:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const type = searchParams.get('type');
  const summary = searchParams.get('summary') === 'true';

  if (summary) {
    const data = await getBusinessSummary();
    return ok(data);
  }

  if (type === 'reviews' && id) {
    const reviews = await listReviews(id);
    return ok(reviews);
  }

  if (id) {
    const business = await getBusiness(id);
    if (!business) throw errors.notFound();
    return ok(business);
  }

  const businesses = await listBusinesses();
  return ok(businesses);
});

export const POST = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`services:business:${clientKey(request)}`, { windowMs: 60_000, max: 30 });
  if (!limit.allowed) throw errors.tooMany();
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') || 'business';

  if (type === 'review') {
    const { user } = await requireAuth(request);
    const data = await parseJson(request, reviewSchema);
    const review = await submitReview(user.id, data);
    return ok(review, 201);
  }

  if (type === 'report') {
    const { user } = await requireAuth(request);
    const data = await parseJson(request, reportSchema);
    const report = await reportSuspiciousBusiness(user.id, data.businessId, data.comment || 'Suspicious business reported');
    return ok(report, 201);
  }

  const { user } = await requireAuth(request);
  const data = await parseJson(request, businessSchema);
  const business = await createBusiness(user.id, data);
  return ok(business, 201);
});
