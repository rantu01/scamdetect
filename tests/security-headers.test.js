import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import * as db from '@/lib/db';
import { resetRateLimits } from '@/lib/rate-limit';

let registerPOST;
let securityHeaders;

beforeAll(async () => {
  ({ POST: registerPOST } = await import('@/app/api/auth/register/route'));
  const config = await import('../next.config.mjs');
  securityHeaders = await config.default.headers();
});

beforeEach(async () => {
  await db.resetDevelopmentStore();
  resetRateLimits();
});

function request(body, options = {}) {
  const headers = { 'content-type': 'application/json', origin: 'http://localhost:3000' };
  return new NextRequest(`http://localhost:3000/api/auth/register`, {
    method: 'POST',
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

const expectedHeaders = (response) => {
  expect(response.headers.get('x-content-type-options')).toBe('nosniff');
  expect(response.headers.get('x-frame-options')).toBe('DENY');
  expect(response.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
  expect(response.headers.get('permissions-policy')).toContain('camera=()');
  expect(response.headers.get('permissions-policy')).toContain('microphone=()');
  expect(response.headers.get('permissions-policy')).toContain('geolocation=()');
};

describe('API security headers', () => {
  it('allows Next.js bootstrap scripts without enabling eval outside development', () => {
    const policy = securityHeaders[0].headers.find(({ key }) => key === 'Content-Security-Policy').value;
    expect(policy).toContain("script-src 'self' 'unsafe-inline'");
    expect(policy).not.toContain("'unsafe-eval'");
  });

  it('sets baseline headers on validation errors', async () => {
    const response = await registerPOST(request({ name: 'X', email: 'not-an-email', password: 'weak' }));
    expect(response.status).toBe(400);
    expectedHeaders(response);
    expect(response.headers.get('strict-transport-security')).toBeNull();
  });

  it('sets baseline headers on successful registration', async () => {
    const response = await registerPOST(
      request({ name: 'Test User', email: 'user@example.com', password: 'strong-password-1' }),
    );
    expect(response.status).toBe(201);
    expectedHeaders(response);
    expect(response.headers.get('set-cookie')).toContain('HttpOnly');
    expect(response.headers.get('set-cookie')).toMatch(/SameSite=lax/i);
  });
});
