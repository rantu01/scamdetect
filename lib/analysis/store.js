import * as db from '@/lib/db';
import { extractUrls, normalizeText } from './text';
import { normalizeUrl } from './url';

const RISK_LEVELS = new Set(['low', 'medium', 'high', 'critical']);
const CATEGORIES = new Set([
  'phishing', 'fake_job_offer', 'investment_scam', 'financial_fraud', 'fake_giveaway',
  'impersonation', 'otp_theft', 'suspicious_payment', 'fake_ecommerce',
  'social_engineering', 'suspicious_website', 'other_suspicious_activity', 'unknown',
]);

export async function persistAnalysis(userId, result) {
  if (!userId) return null;
  const ownerId = await db.toRef(userId);
  return db.insertOne('analyses', {
    userId: ownerId,
    inputType: result.inputType,
    inputHash: result.inputHash,
    riskScore: result.analysis.riskScore,
    riskLevel: result.analysis.riskLevel,
    category: result.analysis.category,
    analysisResult: result.analysis,
    createdAt: new Date(),
  });
}

export async function buildHistoryFilter(searchParams, userId) {
  const getParam = (key) => (typeof searchParams?.get === 'function' ? searchParams.get(key) : searchParams?.[key]);
  const filter = { userId: await db.toRef(userId) };
  const risk = getParam('riskLevel');
  if (risk && RISK_LEVELS.has(risk)) filter.riskLevel = risk;
  const category = getParam('category');
  if (category && CATEGORIES.has(category)) filter.category = category;
  const query = getParam('q')?.trim().slice(0, 120);
  if (query) {
    // Escaped regex input, treated as untrusted text.
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { 'analysisResult.summary': { $regex: escaped, $options: 'i' } },
      { category: { $regex: escaped, $options: 'i' } },
    ];
  }
  return filter;
}

export async function listAnalyses({ userId, filter, page, limit }) {
  const [items, total] = await Promise.all([
    db.findMany('analyses', { filter, sort: { createdAt: -1 }, skip: (page - 1) * limit, limit }),
    db.count('analyses', filter),
  ]);
  return {
    items: items.map((item) => ({
      id: item.id,
      inputType: item.inputType,
      riskScore: item.riskScore,
      riskLevel: item.riskLevel,
      category: item.category,
      summary: item.analysisResult?.summary || '',
      createdAt: item.createdAt,
    })),
    page,
    limit,
    total,
  };
}

export async function getOwnedAnalysis(id, user) {
  const record = await db.findOne('analyses', { _id: id });
  if (!record) return null;
  if (user.role !== 'admin' && String(record.userId) !== String(user.id)) return null;
  return record;
}

export async function verifiedThreatForHost(host) {
  if (!host) return null;
  return db.findOne('threat_intelligence', {
    domain: host.toLowerCase(),
    verificationStatus: 'verified',
    $or: [{ archivedAt: null }, { archivedAt: { $exists: false } }],
  });
}

export async function localThreatIntelLookup(text) {
  const hosts = [];
  for (const candidate of extractUrls(normalizeText(text))) {
    try {
      hosts.push(normalizeUrl(candidate).host);
    } catch {
      // Ignore malformed embedded URLs.
    }
  }
  for (const host of hosts) {
    const threat = await verifiedThreatForHost(host);
    if (threat) {
      return {
        id: 'verified_threat_match',
        weight: 35,
        severity: 'high',
        category: threat.category || 'phishing',
        name: { en: 'Verified threat intelligence match', bn: 'যাচাইকৃত হুমকি তথ্যের মিল' },
        description: {
          en: 'This domain appears in a moderator-verified threat record.',
          bn: 'এই ডোমেইনটি মডারেটর-যাচাইকৃত হুমকি রেকর্ডে রয়েছে।',
        },
        recommendation: {
          en: 'Avoid the domain and review the verified record for context.',
          bn: 'ডোমেইনটি এড়িয়ে চলুন এবং প্রসঙ্গের জন্য যাচাইকৃত রেকর্ড দেখুন।',
        },
        source: `verified intelligence: ${threat.title || host}`,
      };
    }
  }
  return null;
}

export async function localReputationLookup(host) {
  const threat = await verifiedThreatForHost(host);
  if (!threat) return null;
  return { malicious: true, source: 'verified threat intelligence', category: threat.category || 'phishing' };
}

export async function externalReputationLookup(host) {
  const endpoint = process.env.URL_REPUTATION_ENDPOINT;
  const key = process.env.URL_REPUTATION_API_KEY;
  if (!endpoint || !key) return null;
  try {
    const response = await fetch(`${endpoint}?domain=${encodeURIComponent(host)}`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const raw = await response.text();
    if (raw.length > 8000) return null;
    const parsed = JSON.parse(raw);
    return {
      malicious: parsed.malicious === true,
      source: 'configured reputation provider',
      category: typeof parsed.category === 'string' ? parsed.category.slice(0, 60) : 'phishing',
    };
  } catch {
    return null;
  }
}

export async function reputationLookup(host) {
  const external = await externalReputationLookup(host);
  return external || localReputationLookup(host);
}
