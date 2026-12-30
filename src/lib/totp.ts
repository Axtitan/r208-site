import { createHmac, timingSafeEqual } from "node:crypto";

/* Two-step sign-in with any authenticator app (RFC 6238: SHA-1, six digits, a new code every 30 seconds).
   It is on when ADMIN_TOTP_SECRET is set; the Security page in the admin panel makes that key. */

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function fromBase32(s: string): Buffer | null {
  const t = s.toUpperCase().replace(/[\s=-]/g, "");
  if (!t || /[^A-Z2-7]/.test(t)) return null;
  let bits = 0, value = 0;
  const out: number[] = [];
  for (const c of t) {
    value = ((value << 5) | ALPHABET.indexOf(c)) & 0xffff;
    if ((bits += 5) >= 8) out.push((value >>> (bits -= 8)) & 255);
  }
  return Buffer.from(out);
}

export function codeAt(key: Buffer, step: number): string {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", key).update(msg).digest();
  const n = mac.readUInt32BE(mac[19] & 15) & 0x7fffffff;
  return String(n % 1_000_000).padStart(6, "0");
}

/* The 30-second step the code belongs to, or 0. One step either side is allowed, for a phone whose clock is a little off. */
export function matchCode(key: Buffer, code: string, now = Date.now()): number {
  const given = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(given)) return 0;
  const step = Math.floor(now / 30_000);
  let found = 0;
  for (const s of [step - 1, step, step + 1]) if (timingSafeEqual(Buffer.from(codeAt(key, s)), Buffer.from(given))) found = s;
  return found;
}

/* off: no key is set. broken: a key is set but can't be used, so nobody may sign in until it is fixed. */
export function totpKey(): { state: "off" } | { state: "broken" } | { state: "on"; key: Buffer } {
  const raw = process.env.ADMIN_TOTP_SECRET?.trim();
  if (!raw) return { state: "off" };
  const key = fromBase32(raw);
  return key && key.length >= 16 ? { state: "on", key } : { state: "broken" };
}
