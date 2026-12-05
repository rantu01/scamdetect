import { ok, withErrorHandling } from '@/lib/errors';
import * as db from '@/lib/db';
import { ensureReferencePatterns } from '@/lib/threats';

const REGION_COORDS = {
  Bangladesh: { lat: 23.8, lon: 90.3 },
  Dhaka: { lat: 23.8, lon: 90.3 },
  Chattogram: { lat: 22.35, lon: 91.78 },
  Sylhet: { lat: 24.89, lon: 91.87 },
  'United Kingdom': { lat: 53.5, lon: -2.0 },
  'United States': { lat: 39.8, lon: -98.5 },
  India: { lat: 22.5, lon: 78.9 },
  Singapore: { lat: 1.35, lon: 103.8 },
  Malaysia: { lat: 3.14, lon: 101.69 },
  UAE: { lat: 25.2, lon: 55.27 },
  'Saudi Arabia': { lat: 24.7, lon: 46.67 },
  Canada: { lat: 56.1, lon: -106.3 },
  Germany: { lat: 51.1, lon: 10.4 },
};

const CATEGORY_META = {
  phishing: { code: 'PHSH-41', region: 'Bangladesh', scoreFallback: 74 },
  fake_job_offer: { code: 'JOB-19', region: 'Dhaka', scoreFallback: 68 },
  otp_theft: { code: 'OTP-87', region: 'Bangladesh', scoreFallback: 88 },
  financial_fraud: { code: 'BKS-42', region: 'Bangladesh', scoreFallback: 84 },
  investment_scam: { code: 'INV-28', region: 'Singapore', scoreFallback: 72 },
  impersonation: { code: 'IMP-65', region: 'United Kingdom', scoreFallback: 76 },
  suspicious_payment: { code: 'PAY-76', region: 'UAE', scoreFallback: 66 },
  fake_ecommerce: { code: 'ECO-58', region: 'Malaysia', scoreFallback: 58 },
  fake_giveaway: { code: 'GIV-22', region: 'India', scoreFallback: 54 },
  social_engineering: { code: 'SOC-69', region: 'United States', scoreFallback: 62 },
  suspicious_website: { code: 'URL-38', region: 'Germany', scoreFallback: 70 },
  other_suspicious_activity: { code: 'OTH-14', region: 'Canada', scoreFallback: 45 },
  unknown: { code: 'SAFE-01', region: 'Bangladesh', scoreFallback: 12 },
};

export const GET = withErrorHandling(async () => {
  await ensureReferencePatterns();

  const [analyses, threats, reports, totalAnalyses, totalThreats, totalReports, riskCounts, categoryCounts] =
    await Promise.all([
      db.findMany('analyses', { sort: { createdAt: -1 }, limit: 96 }),
      db.findMany('threat_intelligence', {
        filter: { $or: [{ archivedAt: null }, { archivedAt: { $exists: false } }] },
        sort: { dateReported: -1 },
        limit: 32,
      }),
      db.findMany('scam_reports', { sort: { createdAt: -1 }, limit: 32 }),
      db.count('analyses'),
      db.count('threat_intelligence', { $or: [{ archivedAt: null }, { archivedAt: { $exists: false } }] }),
      db.count('scam_reports'),
      db.groupCount('analyses', 'riskLevel'),
      db.groupCount('analyses', 'category'),
    ]);

  const analysisEvents = analyses.map((item) => {
    const meta = CATEGORY_META[item.category] || CATEGORY_META.unknown;
    const coords = REGION_COORDS[meta.region] || REGION_COORDS.Bangladesh;
    return {
      id: `a-${item.id}`,
      source: 'analysis',
      inputType: item.inputType || 'text',
      category: item.category || 'unknown',
      code: meta.code,
      label: (item.category || 'unknown').replace(/_/g, ' '),
      riskScore: Number(item.riskScore ?? 0),
      riskLevel: item.riskLevel || 'low',
      region: meta.region,
      latitude: coords.lat,
      longitude: coords.lon,
      createdAt: item.createdAt,
    };
  });

  const reportEvents = reports.map((item) => {
    const meta = CATEGORY_META[item.category] || CATEGORY_META.other_suspicious_activity;
    const region = item.region && REGION_COORDS[item.region] ? item.region : meta.region;
    const coords = REGION_COORDS[region] || REGION_COORDS.Bangladesh;
    const riskScore = item.status === 'verified' ? 86 : item.status === 'rejected' ? 18 : 64;
    const riskLevel = riskScore >= 80 ? 'critical' : riskScore >= 60 ? 'high' : riskScore >= 30 ? 'medium' : 'low';
    return {
      id: `r-${item.id}`,
      source: 'report',
      inputType: 'report',
      category: item.category || 'other_suspicious_activity',
      code: meta.code,
      label: item.title,
      riskScore,
      riskLevel,
      region,
      latitude: coords.lat,
      longitude: coords.lon,
      createdAt: item.createdAt,
    };
  });

  const threatEvents = threats.map((item) => {
    const meta = CATEGORY_META[item.category] || CATEGORY_META.phishing;
    const coords = REGION_COORDS[meta.region] || REGION_COORDS.Bangladesh;
    const riskScore = item.verificationStatus === 'verified' ? 90 : item.verificationStatus === 'pending' ? 62 : meta.scoreFallback;
    const riskLevel = riskScore >= 80 ? 'critical' : riskScore >= 60 ? 'high' : riskScore >= 30 ? 'medium' : 'low';
    return {
      id: `t-${item.id}`,
      source: 'threat_intel',
      inputType: item.domain ? 'url' : 'pattern',
      category: item.category || 'phishing',
      code: meta.code,
      label: item.title,
      riskScore,
      riskLevel,
      region: meta.region,
      latitude: coords.lat,
      longitude: coords.lon,
      createdAt: item.dateReported || item.createdAt,
    };
  });

  const events = [...analysisEvents, ...reportEvents, ...threatEvents].slice(0, 96);

  return ok({
    events,
    summary: {
      totalAnalyses,
      totalThreats,
      totalReports,
      byRiskLevel: riskCounts,
      byCategory: categoryCounts,
    },
    generatedAt: new Date().toISOString(),
  });
});
