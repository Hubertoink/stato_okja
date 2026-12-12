import { expect, it, vi } from 'vitest';
import { buildTemporaryPassword, isStrongPassword } from './passwordPolicy';

it('uses Web Crypto for both password generation and shuffling', () => {
  const random = vi.spyOn(globalThis.crypto, 'getRandomValues');
  try {
    const password = buildTemporaryPassword();
    expect(password).toHaveLength(12);
    expect(isStrongPassword(password)).toBe(true);
    expect(random.mock.calls.length).toBeGreaterThanOrEqual(23);
  } finally {
    random.mockRestore();
  }
});
