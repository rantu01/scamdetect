import { describe, expect, it } from 'vitest';
import {
  createToken,
  hashIdentifier,
  hashPassword,
  hasRole,
  verifyPassword,
  verifyToken,
} from '@/lib/auth';

describe('password hashing', () => {
  it('hashes and verifies a password without storing plaintext', async () => {
    const hash = await hashPassword('a-strong-password');
    expect(hash).not.toContain('a-strong-password');
    expect(hash.startsWith('$2')).toBe(true);
    await expect(verifyPassword('a-strong-password', hash)).resolves.toBe(true);
    await expect(verifyPassword('wrong-password', hash)).resolves.toBe(false);
  });
});

describe('session tokens', () => {
  it('signs and verifies a token with the expected claims', async () => {
    const token = await createToken({ userId: 'a'.repeat(24), role: 'user' });
    const claims = await verifyToken(token);
    expect(claims.userId).toBe('a'.repeat(24));
    expect(claims.role).toBe('user');
    expect(claims.jti).toBeTruthy();
  });

  it('rejects tampered and empty tokens', async () => {
    const token = await createToken({ userId: 'b'.repeat(24), role: 'admin' });
    await expect(verifyToken(`${token}tampered`)).resolves.toBeNull();
    await expect(verifyToken('')).resolves.toBeNull();
    await expect(verifyToken(undefined)).resolves.toBeNull();
  });
});

describe('role hierarchy', () => {
  it('inherits lower-role permissions', () => {
    expect(hasRole('user', ['user'])).toBe(true);
    expect(hasRole('user', ['moderator'])).toBe(false);
    expect(hasRole('moderator', ['user', 'moderator'])).toBe(true);
    expect(hasRole('admin', ['admin'])).toBe(true);
    expect(hasRole('guest', ['guest'])).toBe(true);
  });
});

describe('identifier hashing', () => {
  it('produces stable hashes without revealing the input', () => {
    const first = hashIdentifier('01712000000');
    expect(first).toBe(hashIdentifier('01712000000'));
    expect(first).not.toContain('01712000000');
    expect(first).not.toBe(hashIdentifier('01712000001'));
  });
});
