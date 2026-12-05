import { describe, expect, it } from 'vitest';
import { redactConfigItem, redactConfigValue } from '@/lib/admin-config';

describe('admin config secret redaction', () => {
  it.each([
    'AI_API_KEY',
    'provider.apiKey',
    'SESSION_SECRET',
    'access_token',
    'user.password',
    'database.credential',
  ])('redacts values for %s', (key) => {
    expect(redactConfigValue(key, 'sensitive-value')).toBe('[REDACTED]');
    expect(redactConfigItem({ key, value: 'sensitive-value' })).toEqual({
      key,
      value: '[REDACTED]',
    });
  });

  it('preserves non-sensitive values and nulls', () => {
    expect(redactConfigValue('feature.enabled', true)).toBe(true);
    expect(redactConfigValue('feature.value', null)).toBeNull();
  });
});
