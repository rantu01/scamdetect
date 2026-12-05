// Authentication + authorization helpers (server-side only).
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import crypto from 'node:crypto';
import * as db from './db';
import { errors } from './errors';

const COOKIE_NAME = process.env.SESSION_COOKIE_NAME || 'scamsathi_session';
const MAX_AGE_SECONDS = Number.parseInt(process.env.SESSION_MAX_AGE_SECONDS, 10) || 7 * 24 * 60 * 60;
const ROLE_RANK = { guest: 0, user: 1, moderator: 2, admin: 3 };

let secretBytes;

function getSecret() {
  if (secretBytes) return secretBytes;
  const explicit = process.env.SESSION_SECRET || process.env.SCAMSATHI_TEST_SECRET;
  if (explicit) {
    secretBytes = new TextEncoder().encode(explicit);
    return secretBytes;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET must be configured in production');
  }
  // Development-only ephemeral secret: restarting the server invalidates sessions.
  secretBytes = new TextEncoder().encode(crypto.randomBytes(32).toString('hex'));
  return secretBytes;
}

export function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function hashIdentifier(value) {
  return crypto.createHash('sha256').update(String(value).toLowerCase().trim()).digest('hex');
}

export async function createToken({ userId, role }) {
  return new SignJWT({ role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .setJti(crypto.randomUUID())
    .sign(getSecret());
}

export async function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ['HS256'] });
    if (!payload.sub) return null;
    return { userId: payload.sub, role: payload.role, jti: payload.jti };
  } catch {
    return null;
  }
}

export function cookieName() {
  return COOKIE_NAME;
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  };
}

export function setSessionCookie(response, token) {
  response.cookies.set(COOKIE_NAME, token, sessionCookieOptions());
  return response;
}

export function clearSessionCookie(response) {
  response.cookies.set(COOKIE_NAME, '', { ...sessionCookieOptions(), maxAge: 0 });
  return response;
}

export async function createSession(userId, role) {
  const token = await createToken({ userId, role });
  const tokenHash = hashToken(token);
  const ownerId = await db.toRef(userId);
  await db.insertOne('sessions', {
    tokenHash,
    userId: ownerId,
    expiresAt: new Date(Date.now() + MAX_AGE_SECONDS * 1000),
    createdAt: new Date(),
    revokedAt: null,
  });
  return token;
}

export async function revokeSession(token) {
  if (!token) return;
  await db.updateOne('sessions', { tokenHash: hashToken(token) }, { $set: { revokedAt: new Date() } });
}

export function hasRole(role, allowed = ['user']) {
  const current = ROLE_RANK[role] ?? 0;
  return allowed.some((name) => current >= (ROLE_RANK[name] ?? 0));
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: String(user.id ?? user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    preferences: user.preferences || {},
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}

export async function getSessionContext(token) {
  const claims = await verifyToken(token);
  if (!claims) return null;

  const session = await db.findOne('sessions', { tokenHash: hashToken(token) });
  if (!session || session.revokedAt) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) return null;

  const user = await db.findOne('users', { _id: claims.userId });
  if (!user || user.status !== 'active') return null;

  return { token, session, user, claims };
}

export async function getSessionFromRequest(request) {
  return getSessionContext(request.cookies?.get?.(COOKIE_NAME)?.value);
}

export async function requireAuth(request, allowed = ['user']) {
  const context = await getSessionFromRequest(request);
  if (!context) throw errors.unauthorized();
  if (!hasRole(context.user.role, allowed)) throw errors.forbidden();
  return { ...context, user: publicUser(context.user) };
}

export function assertSameOrigin(request) {
  const origin = request.headers?.get?.('origin');
  if (!origin) return;
  let originHost;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw errors.forbidden();
  }
  const host = request.headers?.get?.('x-forwarded-host')
    || request.headers?.get?.('host')
    || request.nextUrl?.host
    || (request.url ? new URL(request.url).host : null);
  if (host && originHost !== host) throw errors.forbidden();
}
