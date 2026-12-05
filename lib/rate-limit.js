// In-process sliding-window limiter. Suitable for a single Node instance;
// multi-instance deployments need a shared store (documented as a limitation).
const buckets = new Map();

export const DEFAULT_WINDOW_MS = 60_000;
export const DEFAULT_MAX_REQUESTS = 30;

function windowMs() {
  const value = Number.parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_WINDOW_MS;
}

function maxRequests() {
  const value = Number.parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_MAX_REQUESTS;
}

export function checkRateLimit(key, options = {}) {
  const now = Date.now();
  const span = options.windowMs || windowMs();
  const limit = options.max || maxRequests();
  const hits = (buckets.get(key) || []).filter((timestamp) => now - timestamp < span);

  if (hits.length >= limit) {
    buckets.set(key, hits);
    return { allowed: false, remaining: 0, retryAfterMs: Math.max(0, span - (now - hits[0])) };
  }

  hits.push(now);
  buckets.set(key, hits);
  return { allowed: true, remaining: limit - hits.length, retryAfterMs: 0 };
}

export function clientKey(request) {
  const forwarded = request.headers?.get?.('x-forwarded-for');
  const ip = forwarded?.split(',')[0]?.trim()
    || request.headers?.get?.('x-real-ip')
    || 'local';
  return ip;
}

export function resetRateLimits() {
  buckets.clear();
}
