import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import * as db from '@/lib/db';
import { resetRateLimits } from '@/lib/rate-limit';
import { validateImage, MAX_UPLOAD_BYTES } from '@/lib/uploads';
import { ApiError } from '@/lib/errors';

let reportPOST;
let reportGET;
let reportDetailGET;
let reportPATCH;
let threatsGET;
let threatsDetailGET;
let learningGET;
let learningDetailGET;
let savedGET;
let savedPOST;
let savedDELETE;
let textPOST;
let registerPOST;
let imagePOST;
let cookieName;

beforeAll(async () => {
  ({ POST: reportPOST, GET: reportGET } = await import('@/app/api/reports/route'));
  ({ GET: reportDetailGET, PATCH: reportPATCH } = await import('@/app/api/reports/[id]/route'));
  ({ GET: threatsGET } = await import('@/app/api/threats/route'));
  ({ GET: threatsDetailGET } = await import('@/app/api/threats/[id]/route'));
  ({ GET: learningGET } = await import('@/app/api/learning/route'));
  ({ GET: learningDetailGET } = await import('@/app/api/learning/[slug]/route'));
  ({ GET: savedGET, POST: savedPOST, DELETE: savedDELETE } = await import('@/app/api/me/saved/route'));
  ({ POST: textPOST } = await import('@/app/api/analyze/text/route'));
  ({ POST: registerPOST } = await import('@/app/api/auth/register/route'));
  ({ POST: imagePOST } = await import('@/app/api/analyze/image/route'));
  ({ cookieName } = await import('@/lib/auth'));
});

beforeEach(async () => {
  await db.resetDevelopmentStore();
  resetRateLimits();
});

function request(path, body, options = {}) {
  const headers = { origin: options.origin || 'http://localhost:3000' };
  if (body !== undefined && !(body instanceof FormData)) {
    headers['content-type'] = 'application/json';
  }
  if (options.cookie) headers.cookie = `${cookieName()}=${options.cookie}`;
  return new NextRequest(`http://localhost:3000${path}`, {
    method: options.method || (body !== undefined ? 'POST' : 'GET'),
    headers,
    ...(body !== undefined
      ? { body: body instanceof FormData ? body : JSON.stringify(body) }
      : {}),
  });
}

async function makeUser(email) {
  const response = await registerPOST(request('/api/auth/register', {
    name: 'Phase Six User', email, password: 'phase6-password-1',
  }));
  return response.cookies.get(cookieName())?.value;
}

const reportData = {
  title: 'Fake recruiter asked for registration fee',
  description: 'A recruiter offered a remote job and asked for a 500 BDT registration fee before any contract.',
  category: 'fake_job_offer',
  phone: '01712000000',
  website: 'https://jobs-offer.example.xyz/apply',
};

describe('community reports', () => {
  it('submits a report without exposing raw phone numbers', async () => {
    const cookie = await makeUser('reporter@example.com');
    const response = await reportPOST(request('/api/reports', reportData, { cookie }));
    expect(response.status).toBe(201);
    const { report } = (await response.json()).data;
    expect(report.status).toBe('pending');
    expect(JSON.stringify(report)).not.toContain('01712000000');

    const stored = await db.findOne('scam_reports', { _id: report.id });
    expect(stored.phoneHash).not.toContain('01712000000');
  });

  it('detects duplicates and enforces ownership', async () => {
    const alice = await makeUser('alice6@example.com');
    const bob = await makeUser('bob6@example.com');
    const first = await reportPOST(request('/api/reports', reportData, { cookie: alice }));
    const { report } = (await first.json()).data;

    const duplicate = await reportPOST(request('/api/reports', reportData, { cookie: bob }));
    expect(duplicate.status).toBe(409);
    const duplicatePayload = await duplicate.json();
    expect(duplicatePayload.error.details.existingId).toBe(report.id);

    const foreign = await reportDetailGET(
      request(`/api/reports/${report.id}`, undefined, { cookie: bob }),
      { params: Promise.resolve({ id: report.id }) },
    );
    expect(foreign.status).toBe(404);

    const patched = await reportPATCH(
      request(`/api/reports/${report.id}`, { region: 'Dhaka' }, { cookie: alice, method: 'PATCH' }),
      { params: Promise.resolve({ id: report.id }) },
    );
    expect(patched.status).toBe(200);

    await db.updateOne('scam_reports', { _id: report.id }, { $set: { status: 'verified' } });
    const locked = await reportPATCH(
      request(`/api/reports/${report.id}`, { region: 'Sylhet' }, { cookie: alice, method: 'PATCH' }),
      { params: Promise.resolve({ id: report.id }) },
    );
    expect(locked.status).toBe(409);
  });

  it('lists only the caller’s reports', async () => {
    const alice = await makeUser('alice-list@example.com');
    const bob = await makeUser('bob-list@example.com');
    await reportPOST(request('/api/reports', reportData, { cookie: alice }));
    await reportPOST(request('/api/reports', { ...reportData, title: 'Another phishing report', description: 'A different phishing attempt with a lookalike domain asking for credentials.' }, { cookie: bob }));
    const response = await reportGET(request('/api/reports?page=1&limit=10', undefined, { cookie: alice }));
    const payload = (await response.json()).data;
    expect(payload.total).toBe(1);
    expect(payload.items[0].reporterId).not.toBeUndefined();
  });
});

describe('threat intelligence and learning', () => {
  it('serves clearly labelled reference patterns', async () => {
    const response = await threatsGET(request('/api/threats?page=1&limit=20'));
    const payload = (await response.json()).data;
    expect(payload.total).toBeGreaterThanOrEqual(5);
    expect(payload.items.every((item) => item.source === 'reference_pattern')).toBe(true);
    expect(payload.items.every((item) => item.verificationStatus === 'reference')).toBe(true);

    const filtered = await threatsGET(request('/api/threats?category=phishing'));
    expect((await filtered.json()).data.items.length).toBeGreaterThan(0);

    const detail = await threatsDetailGET(
      request(`/api/threats/${payload.items[0].id}`),
      { params: Promise.resolve({ id: payload.items[0].id }) },
    );
    expect(detail.status).toBe(200);
  });

  it('serves all ten safety guides', async () => {
    const list = (await (await learningGET(request('/api/learning'))).json()).data;
    expect(list.total).toBe(10);
    const detail = await learningDetailGET(
      request('/api/learning/otp-protection'),
      { params: Promise.resolve({ slug: 'otp-protection' }) },
    );
    expect(detail.status).toBe(200);
    expect((await detail.json()).data.article.checklist.length).toBeGreaterThan(0);

    const missing = await learningDetailGET(
      request('/api/learning/does-not-exist'),
      { params: Promise.resolve({ slug: 'does-not-exist' }) },
    );
    expect(missing.status).toBe(404);
  });
});

describe('saved threats', () => {
  it('saves and removes an owned analysis', async () => {
    const cookie = await makeUser('saved@example.com');
    const analyzed = await textPOST(request('/api/analyze/text', {
      text: 'Send your OTP and pay a registration fee now.',
    }, { cookie }));
    const { savedId } = (await analyzed.json()).data;

    const added = await savedPOST(request('/api/me/saved', { targetType: 'analysis', targetId: savedId }, { cookie }));
    expect(added.status).toBe(201);
    const listed = (await (await savedGET(request('/api/me/saved', undefined, { cookie }))).json()).data;
    expect(listed.total).toBe(1);

    const removed = await savedDELETE(
      request(`/api/me/saved?targetType=analysis&targetId=${savedId}`, undefined, { cookie, method: 'DELETE' }),
    );
    expect(removed.status).toBe(200);
    expect((await (await savedGET(request('/api/me/saved', undefined, { cookie }))).json()).data.total).toBe(0);
  });
});

describe('image upload validation', () => {
  it('accepts a valid PNG signature and rejects fakes and oversized files', () => {
    expect(validateImage('image/png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]))).toBe('png');
    expect(() => validateImage('application/pdf', Buffer.from('%PDF-1.4'))).toThrow(ApiError);
    expect(() => validateImage('image/png', Buffer.from('not-an-image'))).toThrow(ApiError);
    expect(() => validateImage('image/png', Buffer.alloc(MAX_UPLOAD_BYTES + 1, 1))).toThrow(ApiError);
  });

  it('rejects non-image uploads through the API', async () => {
    const cookie = await makeUser('image@example.com');
    const form = new FormData();
    form.append('image', new Blob(['hello'], { type: 'text/plain' }), 'notes.txt');
    const response = await imagePOST(request('/api/analyze/image', form, { cookie }));
    expect(response.status).toBe(400);
  });
});
