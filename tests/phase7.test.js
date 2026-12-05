import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import * as db from '@/lib/db';
import { resetRateLimits } from '@/lib/rate-limit';
import { createSession } from '@/lib/auth';
import { cookieName } from '@/lib/auth';

let cookieNameValue;

beforeAll(async () => {
  ({ cookieName: cookieNameValue } = await import('@/lib/auth'));
});

beforeEach(async () => {
  await db.resetDevelopmentStore();
  resetRateLimits();
});

function request(path, options = {}) {
  const headers = { origin: 'http://localhost:3000' };
  if (options.cookie) headers.cookie = `${cookieNameValue()}=${options.cookie}`;
  return new NextRequest(`http://localhost:3000${path}`, {
    method: options.method || 'GET',
    headers,
  });
}

function jsonRequest(path, body, options = {}) {
  const headers = { origin: 'http://localhost:3000', 'content-type': 'application/json' };
  if (options.cookie) headers.cookie = `${cookieNameValue()}=${options.cookie}`;
  return new NextRequest(`http://localhost:3000${path}`, {
    method: options.method || 'POST',
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

async function makeUser({ email, role = 'user' }) {
  const stored = await db.insertOne('users', {
    name: 'Test User',
    email,
    passwordHash: 'hash',
    role,
    status: 'active',
    createdAt: new Date(),
  });
  const token = await createSession(stored.id, role);
  return { id: stored.id, token };
}

async function importAdminModules() {
  const mods = {};
  mods.adminUsersGET = (await import('@/app/api/admin/users/route')).GET;
  mods.adminUsersPATCH = (await import('@/app/api/admin/users/route')).PATCH;
  mods.adminAnalyticsGET = (await import('@/app/api/admin/analytics/route')).GET;
  mods.adminReportsReviewPOST = (await import('@/app/api/admin/reports/[id]/review/route')).POST;
  mods.adminConfigGET = (await import('@/app/api/admin/config/route')).GET;
  return mods;
}

describe('RBAC matrix — admin and moderator access boundaries', () => {
  it('denies anonymous access to admin routes', async () => {
    const { adminUsersGET } = await importAdminModules();
    const response = await adminUsersGET(request('/api/admin/users'));
    expect(response.status).toBe(401);
  });

  it('denies a regular user access to admin user management', async () => {
    const { token } = await makeUser({ email: 'user@example.com', role: 'user' });
    const { adminUsersGET } = await importAdminModules();
    const response = await adminUsersGET(request('/api/admin/users', { cookie: token }));
    expect(response.status).toBe(403);
  });

  it('denies a regular user access to admin config', async () => {
    const { token } = await makeUser({ email: 'user2@example.com', role: 'user' });
    const { adminConfigGET } = await importAdminModules();
    const response = await adminConfigGET(request('/api/admin/config', { cookie: token }));
    expect(response.status).toBe(403);
  });

  it('denies a moderator access to admin user management and config', async () => {
    const { token } = await makeUser({ email: 'mod@example.com', role: 'moderator' });
    const { adminUsersGET, adminConfigGET } = await importAdminModules();
    expect((await adminUsersGET(request('/api/admin/users', { cookie: token }))).status).toBe(403);
    expect((await adminConfigGET(request('/api/admin/config', { cookie: token }))).status).toBe(403);
  });

  it('allows an admin to access user management, config, and analytics', async () => {
    const { token } = await makeUser({ email: 'admin@example.com', role: 'admin' });
    const { adminUsersGET, adminConfigGET, adminAnalyticsGET } = await importAdminModules();
    expect((await adminUsersGET(request('/api/admin/users', { cookie: token }))).status).toBe(200);
    await db.insertOne('system_settings', { key: 'AI_API_KEY', value: 'test-secret-value' });
    const configResponse = await adminConfigGET(request('/api/admin/config', { cookie: token }));
    expect(configResponse.status).toBe(200);
    const configBody = await configResponse.json();
    expect(configBody.data.items).toContainEqual(
      expect.objectContaining({ key: 'AI_API_KEY', value: '[REDACTED]' }),
    );
    expect(JSON.stringify(configBody)).not.toContain('test-secret-value');
    expect((await adminAnalyticsGET(request('/api/admin/analytics', { cookie: token }))).status).toBe(200);
  });

  it('allows a moderator to review a report via the admin endpoint', async () => {
    const { token } = await makeUser({ email: 'mod2@example.com', role: 'moderator' });
    const { adminReportsReviewPOST } = await importAdminModules();

    const reporterId = await db.toRef('a'.repeat(24));
    const report = await db.insertOne('scam_reports', {
      reporterId,
      title: 'Test report',
      description: 'A test report for RBAC verification.',
      category: 'fake_job_offer',
      status: 'pending',
      fingerprint: 'fp',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const req = jsonRequest(`/api/admin/reports/${report.id}/review`, {
      status: 'verified',
      moderatorNotes: 'Looks fine.',
    }, { cookie: token });
    const response = await adminReportsReviewPOST(req, { params: Promise.resolve({ id: report.id }) });
    expect(response.status).toBe(200);
  });

  it('prevents a regular user from reviewing a report via the admin endpoint', async () => {
    const { token } = await makeUser({ email: 'user3@example.com', role: 'user' });
    const { adminReportsReviewPOST } = await importAdminModules();

    const reporterId = await db.toRef('b'.repeat(24));
    const report = await db.insertOne('scam_reports', {
      reporterId,
      title: 'Test report two',
      description: 'Another test report.',
      category: 'phishing',
      status: 'pending',
      fingerprint: 'fp2',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const req = jsonRequest(`/api/admin/reports/${report.id}/review`, {
      status: 'rejected',
      moderatorNotes: 'Spam.',
    }, { cookie: token });
    const response = await adminReportsReviewPOST(req, { params: Promise.resolve({ id: report.id }) });
    expect(response.status).toBe(403);
  });

  it('allows an admin to update a user role', async () => {
    const { token } = await makeUser({ email: 'admin2@example.com', role: 'admin' });
    const { adminUsersPATCH } = await importAdminModules();

    const target = await db.insertOne('users', {
      name: 'Target',
      email: 'target@example.com',
      passwordHash: 'hash',
      role: 'user',
      status: 'active',
      createdAt: new Date(),
    });

    const req = jsonRequest('/api/admin/users', {
      userId: target.id,
      role: 'moderator',
    }, { cookie: token, method: 'PATCH' });
    const response = await adminUsersPATCH(req);
    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.data.user.role).toBe('moderator');
  });

  it('prevents an admin from modifying their own account', async () => {
    const { id, token } = await makeUser({ email: 'admin3@example.com', role: 'admin' });
    const { adminUsersPATCH } = await importAdminModules();

    const req = jsonRequest('/api/admin/users', {
      userId: id,
      role: 'user',
    }, { cookie: token, method: 'PATCH' });
    const response = await adminUsersPATCH(req);
    expect(response.status).toBe(400);
  });

  it('lists only own moderation logs for a moderator, all logs for admin', async () => {
    const { listModerationLogs } = await import('@/lib/threats');
    const moderatorId = await db.toRef('mod-user-id');
    await db.insertOne('moderation_logs', {
      reportId: 'c'.repeat(24),
      moderatorId,
      action: 'admin.report.review',
      createdAt: new Date(),
    });
    const modLogs = await listModerationLogs({ user: { role: 'moderator', id: 'mod-user-id' } });
    const adminLogs = await listModerationLogs({ user: { role: 'admin', id: 'admin-user-id' } });
    expect(modLogs.items.length).toBe(1);
    expect(adminLogs.items.length).toBeGreaterThanOrEqual(1);
  });
});
