import { ok, withErrorHandling } from '@/lib/errors';
import { requireAuth } from '@/lib/auth';
import { checkRateLimit, clientKey } from '@/lib/rate-limit';
import { errors } from '@/lib/errors';
import * as db from '@/lib/db';
import { groupCount } from '@/lib/db';

export const GET = withErrorHandling(async (request) => {
  const limit = checkRateLimit(`admin-analytics:${clientKey(request)}`, { windowMs: 60_000, max: 60 });
  if (!limit.allowed) throw errors.tooMany();
  const { user } = await requireAuth(request, ['moderator', 'admin']);

  const [totalUsers, totalAnalyses, totalReports, pendingReports, threatCounts, categoryCounts, riskCounts] =
    await Promise.all([
      db.count('users'),
      db.count('analyses'),
      db.count('scam_reports'),
      db.count('scam_reports', { status: 'pending' }),
      groupCount('threat_intelligence', 'verificationStatus'),
      groupCount('analyses', 'category'),
      groupCount('analyses', 'riskLevel'),
    ]);

  return ok({
    users: { total: totalUsers },
    analyses: { total: totalAnalyses, byCategory: categoryCounts, byRiskLevel: riskCounts },
    reports: { total: totalReports, pending: pendingReports },
    threats: { byVerification: threatCounts },
    generatedAt: new Date().toISOString(),
  });
});
