import { describe, expect, it } from 'vitest';
import { cleanText, parseOrThrow, pagination, requireObjectId, strictObject } from '@/lib/validate';
import { z } from 'zod';

const schema = strictObject({ email: z.email(), role: z.string().optional() });

describe('validation helpers', () => {
  it('rejects unknown keys to prevent operator injection', () => {
    expect(() => parseOrThrow(schema, { email: 'a@b.com', $ne: null })).toThrow();
    expect(parseOrThrow(schema, { email: 'a@b.com' })).toEqual({ email: 'a@b.com' });
  });

  it('strips control characters and normalizes line endings', () => {
    expect(cleanText('hello\u0000world\r\nnext')).toBe('helloworld\nnext');
    expect(cleanText('  spaced  ')).toBe('spaced');
  });

  it('caps pagination and validates ids', () => {
    expect(pagination(new URLSearchParams('page=0&limit=9999'))).toEqual({ page: 1, limit: 100 });
    expect(() => requireObjectId('not-an-id')).toThrow();
    expect(requireObjectId('a'.repeat(24))).toBe('a'.repeat(24));
  });
});
