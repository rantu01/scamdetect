import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import * as db from '@/lib/db';
import { resetRateLimits } from '@/lib/rate-limit';

let registerPOST;
let loginPOST;
let meGET;
let logoutPOST;
let cookieName;

beforeAll(async () => {
  ({ POST: registerPOST } = await import('@/app/api/auth/register/route'));
  ({ POST: loginPOST } = await import('@/app/api/auth/login/route'));
  ({ GET: meGET } = await import('@/app/api/auth/me/route'));
  ({ POST: logoutPOST } = await import('@/app/api/auth/logout/route'));
  ({ cookieName } = await import('@/lib/auth'));
});

beforeEach(async () => {
  await db.resetDevelopmentStore();
  resetRateLimits();
});

function request(path, body, options = {}) {
  const headers = { 'content-type': 'application/json', origin: options.origin || 'http://localhost:3000' };
  if (options.cookie) headers.cookie = `${cookieName()}=${options.cookie}`;
  return new NextRequest(`http://localhost:3000${path}`, {
    method: options.method || (body ? 'POST' : 'GET'),
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

async function register(email = 'user@example.com', password = 'strong-password-1') {
  const response = await registerPOST(request('/api/auth/register', { name: 'Test User', email, password }));
  return { response, cookie: response.cookies.get(cookieName())?.value };
}

describe('auth API', () => {
  it('registers a user with a hashed password and HttpOnly cookie', async () => {
    const { response, cookie } = await register();
    expect(response.status).toBe(201);
    const payload = await response.json();
    expect(payload.success).toBe(true);
    expect(payload.data.user.role).toBe('user');
    expect(JSON.stringify(payload)).not.toContain('passwordHash');

    const stored = await db.findOne('users', { email: 'user@example.com' });
    expect(stored.passwordHash).not.toContain('strong-password-1');
    expect(cookie).toBeTruthy();
    expect(response.headers.get('set-cookie')).toContain('HttpOnly');
  });

  it('rejects duplicate registrations and malformed input', async () => {
    await register();
    const duplicate = await registerPOST(request('/api/auth/register', {
      name: 'Other User', email: 'user@example.com', password: 'strong-password-1',
    }));
    expect(duplicate.status).toBe(409);

    const malformed = await registerPOST(request('/api/auth/register', {
      name: 'X', email: 'x@example.com', password: 'strong-password-1', role: 'admin',
    }));
    expect(malformed.status).toBe(400);
  });

  it('logs in with valid credentials and rejects invalid ones', async () => {
    await register();
    const good = await loginPOST(request('/api/auth/login', {
      email: 'user@example.com', password: 'strong-password-1',
    }));
    expect(good.status).toBe(200);
    expect(good.cookies.get(cookieName())?.value).toBeTruthy();

    const bad = await loginPOST(request('/api/auth/login', {
      email: 'user@example.com', password: 'wrong-password',
    }));
    expect(bad.status).toBe(401);
  });

  it('protects /me and revokes sessions on logout', async () => {
    const anonymous = await meGET(request('/api/auth/me'));
    expect(anonymous.status).toBe(401);

    const { cookie } = await register();
    const authenticated = await meGET(request('/api/auth/me', null, { cookie }));
    expect(authenticated.status).toBe(200);
    expect((await authenticated.json()).data.user.email).toBe('user@example.com');

    const logout = await logoutPOST(request('/api/auth/logout', {}, { cookie, method: 'POST' }));
    expect(logout.status).toBe(200);
    const afterLogout = await meGET(request('/api/auth/me', null, { cookie }));
    expect(afterLogout.status).toBe(401);
  });

  it('rejects cross-origin state-changing requests', async () => {
    const response = await registerPOST(request('/api/auth/register', {
      name: 'Test User', email: 'evil@example.com', password: 'strong-password-1',
    }, { origin: 'https://evil.example' }));
    expect(response.status).toBe(403);
  });

  it('rate limits repeated attempts', async () => {
    for (let index = 0; index < 10; index += 1) {
      await registerPOST(request('/api/auth/register', {
        name: 'Rate User', email: `rate${index}@example.com`, password: 'strong-password-1',
      }));
    }
    const limited = await registerPOST(request('/api/auth/register', {
      name: 'Rate User', email: 'rate10@example.com', password: 'strong-password-1',
    }));
    expect(limited.status).toBe(429);
  }, 20000);
});
