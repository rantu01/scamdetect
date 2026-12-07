import { describe, expect, it } from 'vitest';
import { getUserDisplayName } from '@/lib/user';

describe('user display name', () => {
  it('uses the saved name when it is present', () => {
    expect(getUserDisplayName({ name: 'Samira Rahman', email: 'samira@example.com' }))
      .toBe('Samira Rahman');
  });

  it('uses the email instead of a literal name placeholder', () => {
    expect(getUserDisplayName({ name: '{user.name}', email: 'samira@example.com' }))
      .toBe('samira@example.com');
  });

  it('falls back to a member label when no usable name or email exists', () => {
    expect(getUserDisplayName({ name: '  ' })).toBe('Member');
  });
});
