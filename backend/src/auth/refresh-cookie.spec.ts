import { readRefreshCookie, sealRefreshCookie } from './refresh-cookie';

describe('refresh cookie', () => {
  const token = 'b'.repeat(48) + '.' + 'Z'.repeat(64);

  it('seals each cookie independently and authenticates the payload', () => {
    const sealed = sealRefreshCookie(token);
    expect(sealed).not.toContain(token);
    expect(sealRefreshCookie(token)).not.toBe(sealed);
    expect(readRefreshCookie(sealed)).toBe(token);
    const changed = sealed.slice(0, 20) + (sealed[20] === 'A' ? 'B' : 'A') + sealed.slice(21);
    expect(readRefreshCookie(changed)).toBe('');
    expect(readRefreshCookie(sealed.slice(0, -4))).toBe('');
    expect(readRefreshCookie('v1.bad')).toBe('');
  });

  it('accepts only the previous token format during rotation', () => {
    expect(readRefreshCookie(token)).toBe(token);
    expect(readRefreshCookie(token + '.extra')).toBe('');
    expect(readRefreshCookie('')).toBe('');
  });
});
