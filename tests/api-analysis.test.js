import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import * as db from '@/lib/db';
import { resetRateLimits } from '@/lib/rate-limit';

let textPOST;
let urlPOST;
let historyGET;
let detailGET;
let detailDELETE;
let registerPOST;
let cookieName;

beforeAll(async () => {
  ({ POST: textPOST } = await import('@/app/api/analyze/text/route'));
  ({ POST: urlPOST } = await import('@/app/api/analyze/url/route'));
  ({ GET: historyGET } = await import('@/app/api/analyze/history/route'));
  ({ GET: detailGET, DELETE: detailDELETE } = await import('@/app/api/analyze/[id]/route'));
  ({ POST: registerPOST } = await import('@/app/api/auth/register/route'));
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

async function makeUser(email) {
  const response = await registerPOST(request('/api/auth/register', {
    name: 'Analysis User', email, password: 'analysis-password-1',
  }));
  return response.cookies.get(cookieName())?.value;
}

describe('analysis API', () => {
  it('analyzes text for guests without persisting it', async () => {
    const response = await textPOST(request('/api/analyze/text', {
      text: 'Congratulations! Pay 500 BDT registration fee to confirm your remote job.',
    }));
    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.success).toBe(true);
    expect(payload.data.analysis.riskScore).toBeGreaterThan(0);
    expect(payload.data.savedId).toBeNull();
    await expect(db.count('analyses', {})).resolves.toBe(0);
  });

  it('persists authenticated analyses and enforces ownership', async () => {
    const alice = await makeUser('alice@example.com');
    const bob = await makeUser('bob@example.com');

    const created = await textPOST(request('/api/analyze/text', {
      text: 'Send your OTP to confirm. Guaranteed 30% return every week.',
    }, { cookie: alice }));
    expect(created.status).toBe(200);
    const { savedId } = (await created.json()).data;
    expect(savedId).toBeTruthy();

    const mine = await detailGET(request(`/api/analyze/${savedId}`, null, { cookie: alice }), { params: Promise.resolve({ id: savedId }) });
    expect(mine.status).toBe(200);
    expect((await mine.json()).data.analysis.riskScore).toBeGreaterThan(0);

    const theirs = await detailGET(request(`/api/analyze/${savedId}`, null, { cookie: bob }), { params: Promise.resolve({ id: savedId }) });
    expect(theirs.status).toBe(404);

    const history = await historyGET(request('/api/analyze/history?page=1&limit=10', null, { cookie: alice }));
    expect(history.status).toBe(200);
    expect((await history.json()).data.total).toBe(1);

    const deleted = await detailDELETE(request(`/api/analyze/${savedId}`, {}, { cookie: alice, method: 'DELETE' }), { params: Promise.resolve({ id: savedId }) });
    expect(deleted.status).toBe(200);
    await expect(db.count('analyses', {})).resolves.toBe(0);
  });

  it('returns structured validation and cross-origin errors', async () => {
    const empty = await textPOST(request('/api/analyze/text', { text: '' }));
    expect(empty.status).toBe(400);
    const extra = await textPOST(request('/api/analyze/text', { text: 'hello', role: 'admin' }));
    expect(extra.status).toBe(400);
    const foreign = await textPOST(request('/api/analyze/text', { text: 'hello' }, { origin: 'https://evil.example' }));
    expect(foreign.status).toBe(403);
  });

  it('rejects SSRF targets through the URL endpoint', async () => {
    const response = await urlPOST(request('/api/analyze/url', { url: 'http://169.254.169.254/latest/meta-data' }));
    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.data.analysis.urlDetails.networkBlocked).toBe(true);
    expect(payload.data.analysis.riskScore).toBe(100);

    const invalid = await urlPOST(request('/api/analyze/url', { url: 'ftp://example.com/file' }));
    expect(invalid.status).toBe(400);
  });

  it('rate limits repeated analyses', async () => {
    for (let index = 0; index < 20; index += 1) {
      await textPOST(request('/api/analyze/text', { text: 'A normal message for rate limiting.' }));
    }
    const limited = await textPOST(request('/api/analyze/text', { text: 'One more message.' }));
    expect(limited.status).toBe(429);
  });
});
