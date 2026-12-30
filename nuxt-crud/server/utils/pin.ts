// PIN 雜湊:scrypt + 每人獨立 salt,資料庫只存 "salt:hash",不存明碼
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const PIN_REGEX = /^\d{4,8}$/; // 4~8 位數字

export function hashPin(pin: string): string {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(pin, salt, 32).toString('hex')}`;
}

export function verifyPin(pin: string, stored: string | null | undefined): boolean {
  if (!stored) return false;
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const a = scryptSync(pin, salt, 32);
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b); // 固定時間比較,避免時間差洩漏
}
