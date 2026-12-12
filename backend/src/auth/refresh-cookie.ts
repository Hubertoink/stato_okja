import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';
import { getJwtSecret } from '../config/security.config';

const VERSION = 'v1.';
const IV_BYTES = 12;
const TAG_BYTES = 16;

function cookieKey() {
  return Buffer.from(hkdfSync('sha256', getJwtSecret(), '', 'stato/refresh-cookie/v1', 32));
}

export function sealRefreshCookie(token: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv('aes-256-gcm', cookieKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  return VERSION + Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString('base64url');
}

export function readRefreshCookie(value: string): string {
  // Existing sessions rotate to the sealed format on their next successful refresh.
  if (!value.startsWith(VERSION)) return /^[a-f0-9]{48}\.[A-Za-z0-9_-]{64}$/.test(value) ? value : '';
  const data = Buffer.from(value.slice(VERSION.length), 'base64url');
  if (data.length <= IV_BYTES + TAG_BYTES || VERSION + data.toString('base64url') !== value) return '';
  const decipher = createDecipheriv('aes-256-gcm', cookieKey(), data.subarray(0, IV_BYTES));
  decipher.setAuthTag(data.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
  try {
    return Buffer.concat([decipher.update(data.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}
