import dns from 'node:dns/promises';
import net from 'node:net';
import { createHash } from 'node:crypto';
import { combineSignals } from './scoring';
import { buildExplanation } from './explain';

const SUSPICIOUS_TLDS = new Set(['.xyz', '.top', '.click', '.loan', '.work', '.gq', '.tk', '.ml', '.ga', '.cf']);
const SUSPICIOUS_PARAMS = ['otp', 'password', 'passwd', 'token', 'session', 'verify', 'login', 'credential', 'pin'];
const BRANDS = ['bkash', 'nagad', 'bank', 'sonali', 'dbbl', 'btrc', 'google', 'facebook', 'microsoft', 'amazon'];
const KNOWN_HOSTS = [
  'bkash.com', 'nagad.com.bd', 'sonalibank.com.bd', 'btrc.gov.bd',
  'google.com', 'facebook.com', 'microsoft.com', 'amazon.com',
];

const LANG = {
  internal: {
    name: { en: 'Internal network target', bn: 'অভ্যন্তরীণ নেটওয়ার্ক লক্ষ্য' },
    description: { en: 'The URL resolves to a private, loopback, link-local, or metadata address and was rejected.', bn: 'লিংকটি ব্যক্তিগত, লুপব্যাক, লিংক-লোকাল বা মেটাডেটা ঠিকানায় রিজল্ভ হয়েছে—তাই বাতিল।' },
    recommendation: { en: 'Do not open this URL. Internal addresses are never valid public websites.', bn: 'এই লিংক খুলবেন না। অভ্যন্তরীণ ঠিকানা কখনো বৈধ পাবলিক ওয়েবসাইট নয়।' },
  },
  ip_literal: {
    name: { en: 'IP address used instead of a domain', bn: 'ডোমেইনের বদলে আইপি ঠিকানা' },
    description: { en: 'Legitimate services rarely link to a raw IP address.', bn: 'বৈধ পরিষেবা সাধারণত কাঁচা আইপি ঠিকানায় লিংক করে না।' },
    recommendation: { en: 'Verify the service domain before visiting.', bn: 'ভিজিট করার আগে পরিষেবার ডোমেইন যাচাই করুন।' },
  },
  punycode: {
    name: { en: 'Encoded (punycode) domain', bn: 'এনকোডেড (পুনিকোড) ডোমেইন' },
    description: { en: 'Punycode can disguise lookalike characters in a domain.', bn: 'পুনিকোড ডোমেইনে একই রকম দেখতে অক্ষর লুকাতে পারে।' },
    recommendation: { en: 'Inspect the decoded domain carefully before clicking.', bn: 'ক্লিক করার আগে ডিকোড করা ডোমেইন ভালোভাবে দেখুন।' },
  },
  subdomains: {
    name: { en: 'Excessive subdomains', bn: 'অতিরিক্ত সাবডোমেইন' },
    description: { en: 'Many subdomains are often used to imitate a trusted brand.', bn: 'বিশ্বস্ত ব্র্যান্ডের অনুকরণে একাধিক সাবডোমেইন ব্যবহৃত হয়।' },
    recommendation: { en: 'Check the registered domain (last two labels), not the subdomain text.', bn: 'সাবডোমেইন নয়, নিবন্ধিত ডোমেইন (শেষ দুই অংশ) দেখুন।' },
  },
  tld: {
    name: { en: 'High-abuse top-level domain', bn: 'অপব্যবহারপ্রবণ টপ-লেভেল ডোমেইন' },
    description: { en: 'This TLD is frequently used by disposable scam sites.', bn: 'এই টপ-লেভেল ডোমেইন সাধারণত অস্থায়ী প্রতারণামূলক সাইটে ব্যবহৃত হয়।' },
    recommendation: { en: 'Treat this link with extra caution.', bn: 'এই লিংকটি বিশেষ সতর্কতার সঙ্গে দেখুন।' },
  },
  params: {
    name: { en: 'Credential-related URL parameters', bn: 'পাসওয়ার্ড-সংক্রান্ত লিংক প্যারামিটার' },
    description: { en: 'The URL contains parameters that may be used to collect credentials or OTPs.', bn: 'লিংকে এমন প্যারামিটার আছে যা পাসওয়ার্ড বা ওটপি সংগ্রহে ব্যবহৃত হতে পারে।' },
    recommendation: { en: 'Never enter credentials or OTPs from a link in a message.', bn: 'বার্তার লিংকে পাসওয়ার্ড বা ওটপি লিখবেন না।' },
  },
  lookalike: {
    name: { en: 'Possible brand lookalike domain', bn: 'সম্ভাব্য নকল ব্র্যান্ড ডোমেইন' },
    description: { en: 'The hostname contains a known brand name but is not the official domain.', bn: 'হোস্টনেমে পরিচিত ব্র্যান্ডের নাম আছে, কিন্তু এটি অফিসিয়াল ডোমেইন নয়।' },
    recommendation: { en: 'Navigate to the service by typing its official address yourself.', bn: 'অফিসিয়াল ঠিকানা নিজে টাইপ করে পরিষেবায় যান।' },
  },
  hyphens: {
    name: { en: 'Hyphen-heavy hostname', bn: 'অতিরিক্ত হাইফেনযুক্ত হোস্টনেম' },
    description: { en: 'A large number of hyphens can make a fake domain look convincing.', bn: 'অনেক হাইফেন জাল ডোমেইনকে বিশ্বাসযোগ্য দেখাতে পারে।' },
    recommendation: { en: 'Compare the hostname with the official spelling character by character.', bn: 'হোস্টনেমের সঙ্গে অফিসিয়াল বানান অক্ষর অনুযায়ী তুলনা করুন।' },
  },
  long_host: {
    name: { en: 'Unusually long hostname', bn: 'অস্বাভাবিকভাবে দীর্ঘ হোস্টনেম' },
    description: { en: 'Long hostnames are often generated to hide the real domain.', bn: 'দীর্ঘ হোস্টনেম প্রকৃত ডোমেইন লুকাতে তৈরি হয়।' },
    recommendation: { en: 'Look for the registered domain at the end of the hostname.', bn: 'হোস্টনেমের শেষে নিবন্ধিত ডোমেইন খুঁজুন।' },
  },
  userinfo: {
    name: { en: 'Credentials embedded in URL', bn: 'লিংকের ভেতরে প্রবেশ তথ্য' },
    description: { en: 'The URL contains user:password information before the host.', bn: 'লিংকের হোস্টের আগে ব্যবহারকারী ও পাসওয়ার্ড রয়েছে।' },
    recommendation: { en: 'Do not open the link; embedded credentials are a red flag.', bn: 'লিংকটি খুলবেন না; ভেতরের প্রবেশ তথ্য সতর্কতার চিহ্ন।' },
  },
  port: {
    name: { en: 'Non-standard port', bn: 'অস্বাভাবিক পোর্ট' },
    description: { en: 'The URL uses a port other than the standard 80/443.', bn: 'লিংকটি ৮০/৪৪৩ ছাড়া অন্য পোর্ট ব্যবহার করেছে।' },
    recommendation: { en: 'Verify why a non-standard port is used before visiting.', bn: 'ভিজিট করার আগে অস্বাভাবিক পোর্টের কারণ যাচাই করুন।' },
  },
  no_https: {
    name: { en: 'No HTTPS', bn: 'HTTPS নেই' },
    description: { en: 'The link uses plain HTTP, so traffic is not encrypted.', bn: 'লিংকটি সাধারণ HTTP ব্যবহার করে, তাই ট্রাফিক এনক্রিপ্টেড নয়।' },
    recommendation: { en: 'Do not submit personal information over HTTP.', bn: 'HTTP-তে ব্যক্তিগত তথ্য জমা দেবেন না।' },
  },
  dns_failed: {
    name: { en: 'DNS resolution failed', bn: 'DNS রিজল্ভ ব্যর্থ' },
    description: { en: 'The hostname could not be resolved at analysis time.', bn: 'বিশ্লেষণের সময় হোস্টনেম রিজল্ভ করা যায়নি।' },
    recommendation: { en: 'Confirm the domain spelling before trying again.', bn: 'আবার চেষ্টা করার আগে ডোমেইনের বানান নিশ্চিত করুন।' },
  },
};

function makeIndicator(id, weight, severity, category, evidence = null) {
  const copy = LANG[id];
  return {
    id,
    weight,
    severity,
    category,
    name: copy.name,
    description: copy.description,
    recommendation: copy.recommendation,
    evidence,
    provenance: 'rule_indicator',
  };
}

export function normalizeUrl(raw) {
  let value = String(raw ?? '').trim();
  if (!value) throw new Error('EMPTY_URL');
  if (!/^https?:\/\//i.test(value) && !/^www\./i.test(value)) throw new Error('INVALID_SCHEME');
  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;

  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error('INVALID_URL');
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('INVALID_SCHEME');
  if (parsed.username || parsed.password) throw new Error('CREDENTIALS_IN_URL');

  // `new URL()` keeps brackets around IPv6 literals; strip them so address
  // checks and stored hostnames are canonical.
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!host || host.length > 253) throw new Error('INVALID_HOST');
  // Reject bare/decimal hostnames that are not valid domain names and are not
  // literal IP addresses, so they cannot be used to evade address checks.
  const isLiteralIp = net.isIP(host) > 0;
  if (!isLiteralIp && !host.includes('.')) throw new Error('INVALID_HOST');
  if ((parsed.protocol === 'http:' && parsed.port === '80') || (parsed.protocol === 'https:' && parsed.port === '443')) {
    parsed.port = '';
  }
  return { parsed, normalized: parsed.toString(), host, isIp: net.isIP(host) > 0 };
}

function ipv4ToInt(ip) {
  return ip.split('.').reduce((value, part) => (value * 256) + Number(part), 0) >>> 0;
}

export function isPrivateAddress(address) {
  const ip = String(address || '').toLowerCase();
  if (ip.startsWith('::ffff:')) return isPrivateAddress(ip.slice(7));
  if (net.isIP(ip) === 4) {
    const value = ipv4ToInt(ip);
    const ranges = [
      ['0.0.0.0', '0.255.255.255'],
      ['10.0.0.0', '10.255.255.255'],
      ['100.64.0.0', '100.127.255.255'],
      ['127.0.0.0', '127.255.255.255'],
      ['169.254.0.0', '169.254.255.255'],
      ['172.16.0.0', '172.31.255.255'],
      ['192.0.0.0', '192.0.0.255'],
      ['192.168.0.0', '192.168.255.255'],
      ['198.18.0.0', '198.19.255.255'],
      ['224.0.0.0', '255.255.255.255'],
    ];
    return ranges.some(([start, end]) => value >= ipv4ToInt(start) && value <= ipv4ToInt(end));
  }
  if (net.isIP(ip) === 6) {
    return ip === '::' || ip === '::1'
      || /^f[cd]/.test(ip) || /^fe[89ab]/.test(ip)
      || ip.startsWith('2001:db8') || ip.startsWith('64:ff9b:');
  }
  return true;
}

export function inspectUrlString(raw) {
  let parsed;
  let host;
  let isIp;
  try {
    ({ parsed, host, isIp } = normalizeUrl(raw));
  } catch {
    return [];
  }

  const indicators = [];
  const labels = host.split('.');
  const tld = `.${labels[labels.length - 1]}`;
  const params = [...parsed.searchParams.keys()].map((key) => key.toLowerCase());
  const brandHit = BRANDS.some((brand) => host.includes(brand))
    && !KNOWN_HOSTS.some((known) => host === known || host.endsWith(`.${known}`));

  if (isIp) indicators.push(makeIndicator('ip_literal', 30, 'high', 'suspicious_website', host));
  if (host.includes('xn--')) indicators.push(makeIndicator('punycode', 22, 'high', 'phishing', host));
  if (labels.length > 4) indicators.push(makeIndicator('subdomains', 18, 'medium', 'suspicious_website', host));
  if (SUSPICIOUS_TLDS.has(tld)) indicators.push(makeIndicator('tld', 20, 'high', 'suspicious_website', tld));
  if (params.some((key) => SUSPICIOUS_PARAMS.includes(key))) {
    indicators.push(makeIndicator('params', 24, 'high', 'phishing', params.join(', ')));
  }
  if (brandHit) indicators.push(makeIndicator('lookalike', 30, 'high', 'impersonation', host));
  if ((host.match(/-/g) || []).length >= 3) indicators.push(makeIndicator('hyphens', 12, 'medium', 'suspicious_website', host));
  if (host.length > 60) indicators.push(makeIndicator('long_host', 10, 'medium', 'suspicious_website', host));
  if (parsed.username || parsed.password) indicators.push(makeIndicator('userinfo', 26, 'high', 'phishing', host));
  if (parsed.port && !['80', '443'].includes(parsed.port)) {
    indicators.push(makeIndicator('port', 12, 'medium', 'suspicious_website', parsed.port));
  }
  if (parsed.protocol === 'http:') indicators.push(makeIndicator('no_https', 16, 'medium', 'suspicious_website', 'http'));

  return indicators;
}

async function resolveAddresses(host, lookup) {
  if (net.isIP(host)) return [{ address: host, family: net.isIP(host) }];
  const resolver = lookup || ((value, options) => dns.lookup(value, options));
  const result = await resolver(host, { all: true });
  return Array.isArray(result) ? result : [result];
}

async function checkRedirects(url, options = {}) {
  const fetchImpl = options.fetchImpl || fetch;
  const validate = options.validateTarget || (() => true);
  const chain = [];
  let current = url;
  for (let hop = 0; hop < (options.maxRedirects ?? 2); hop += 1) {
    try {
      const response = await fetchImpl(current, {
        method: 'HEAD',
        redirect: 'manual',
        signal: AbortSignal.timeout(options.timeoutMs ?? 4000),
      });
      const location = response.headers?.get?.('location');
      if (!location || response.status < 300 || response.status >= 400) break;
      const next = new URL(location, current).toString();
      if (!validate(next)) {
        chain.push({ from: current, to: next, blocked: true });
        break;
      }
      chain.push({ from: current, to: next, blocked: false });
      current = next;
    } catch {
      break;
    }
  }
  return chain;
}

export async function analyzeUrl({
  url,
  language = 'en',
  detail = 'simple',
  dnsLookup = null,
  reputationLookup = null,
  followRedirects = false,
  fetchImpl = null,
} = {}) {
  const { parsed, normalized, host, isIp } = normalizeUrl(url);
  const indicators = inspectUrlString(normalized);
  const sources = [];
  let blocked = false;
  let addresses = [];

  try {
    addresses = await resolveAddresses(host, dnsLookup);
    if (addresses.some((entry) => isPrivateAddress(entry.address))) {
      blocked = true;
      indicators.push(makeIndicator('internal', 100, 'critical', 'suspicious_website', host));
    }
  } catch {
    indicators.push(makeIndicator('dns_failed', 10, 'medium', 'suspicious_website', host));
  }

  let redirectChain = [];
  if (!blocked && followRedirects) {
    redirectChain = await checkRedirects(normalized, {
      fetchImpl,
      validateTarget: (target) => {
        try {
          const next = normalizeUrl(target);
          return !next.isIp && !isPrivateAddress(next.host);
        } catch {
          return false;
        }
      },
    });
    if (redirectChain.some((hop) => hop.blocked)) {
      indicators.push(makeIndicator('internal', 100, 'critical', 'suspicious_website', 'redirect target blocked'));
      blocked = true;
    }
  }

  let intelAdjustment = 0;
  if (!blocked && reputationLookup) {
    try {
      const report = await reputationLookup(host);
      if (report?.malicious) {
        intelAdjustment = 35;
        indicators.push({
          id: 'reputation_match',
          weight: 35,
          severity: 'high',
          category: report.category || 'phishing',
          name: { en: 'Known malicious reputation', bn: 'পরিচিত ক্ষতিকর খ্যাতি' },
          description: {
            en: `A configured reputation source flagged this domain (${report.source || 'external source'}).`,
            bn: `কনফিগার করা খ্যাতি উৎস এই ডোমেইনকে চিহ্নিত করেছে (${report.source || 'বাহ্যিক উৎস'})।`,
          },
          recommendation: {
            en: 'Do not visit the domain. Treat the reputation result as an external signal, not proof.',
            bn: 'ডোমেইনটি ভিজিট করবেন না। খ্যাতি ফলাফল বাহ্যিক ইঙ্গিত, প্রমাণ নয়।',
          },
          evidence: host,
          provenance: 'verified_intel',
        });
        sources.push(report.source || 'external reputation source');
      }
    } catch {
      // External reputation is optional and untrusted; failure never blocks the engine.
    }
  }

  const scored = combineSignals(indicators, intelAdjustment);
  const finalRisk = blocked ? 100 : scored.riskScore;
  const finalLevel = blocked ? 'critical' : scored.riskLevel;
  const copy = buildExplanation({
    category: blocked ? 'suspicious_website' : scored.category,
    riskScore: finalRisk,
    riskLevel: finalLevel,
    confidence: blocked ? 'medium' : scored.confidence,
    matches: indicators,
    language,
    detail,
    sources,
  });

  return {
    inputType: 'url',
    inputHash: createHash('sha256').update(normalized).digest('hex'),
    analysis: {
      riskScore: finalRisk,
      riskLevel: finalLevel,
      category: blocked ? 'suspicious_website' : scored.category,
      confidence: blocked ? 'medium' : scored.confidence,
      summary: copy.summary,
      detectedSignals: indicators.map((indicator) => ({
        ruleId: indicator.id,
        name: indicator.name.en,
        nameBn: indicator.name.bn,
        severity: indicator.severity,
        description: indicator.description.en,
        descriptionBn: indicator.description.bn,
        weight: indicator.weight,
        evidence: indicator.evidence || null,
        provenance: indicator.provenance,
      })),
      recommendations: copy.recommendations,
      language: language === 'bn' ? 'bn' : 'en',
      explanation: copy.explanation,
      provenance: {
        verifiedIntel: sources,
        ruleIndicators: indicators.filter((item) => item.provenance === 'rule_indicator').length,
        aiAssessment: null,
        communityAllegations: [],
      },
      aiStatus: 'disabled',
      scoring: { matchedWeight: scored.matchedWeight, intelAdjustment: scored.intelAdjustment, method: 'heuristic' },
      generatedAt: new Date().toISOString(),
      urlDetails: {
        submittedUrl: String(url),
        normalizedUrl: normalized,
        domain: host,
        https: parsed.protocol === 'https:',
        ipAddresses: addresses.map((entry) => entry.address),
        reputationSource: sources[0] || null,
        redirectChain,
        networkBlocked: blocked,
        checkedAt: new Date().toISOString(),
      },
    },
    parsedUrl: { normalized, host },
  };
}

export function normalizeError(error) {
  if (error instanceof Error) {
    if (error.message === 'CREDENTIALS_IN_URL') return 'URLs with embedded credentials are not allowed';
    if (error.message === 'INVALID_SCHEME') return 'Only http and https URLs are supported';
    if (error.message === 'INVALID_HOST') return 'Invalid hostname';
    if (error.message === 'INVALID_URL' || error.message === 'EMPTY_URL') return 'Enter a valid URL';
  }
  return 'Unable to analyze this URL';
}
