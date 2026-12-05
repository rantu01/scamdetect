import { beforeEach, describe, expect, it } from 'vitest';
import { checkRateLimit, resetRateLimits } from '@/lib/rate-limit';

describe('rate limiting', () => {
  beforeEach(() => resetRateLimits());

  it('allows requests under the limit and blocks over it', () => {
    const options = { windowMs: 60_000, max: 3 };
    expect(checkRateLimit('ip:1', options).allowed).toBe(true);
    expect(checkRateLimit('ip:1', options).allowed).toBe(true);
    expect(checkRateLimit('ip:1', options).allowed).toBe(true);
    const blocked = checkRateLimit('ip:1', options);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);
  });

  it('tracks separate keys independently', () => {
    const options = { windowMs: 60_000, max: 1 };
    expect(checkRateLimit('ip:a', options).allowed).toBe(true);
    expect(checkRateLimit('ip:b', options).allowed).toBe(true);
    expect(checkRateLimit('ip:a', options).allowed).toBe(false);
  });
});
