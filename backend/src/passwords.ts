/**
 * Password hashing (SECURITY.md P1–P3): bcrypt, cost 12 (hashes start "$2b$12$"). bcrypt reads only 72 bytes,
 * so longer passwords are rejected at registration (shared Password schema) and never match at login. Unknown
 * emails still pay for one bcrypt.compare against a dummy hash, so timing doesn't reveal which emails exist.
 */
import { randomBytes } from "node:crypto";
import bcrypt from "bcrypt";

export const BCRYPT_COST = 12;
const MAX_BYTES = 72;

export const hashPassword = (password: string) => bcrypt.hash(password, BCRYPT_COST);

let dummy: Promise<string> | null = null;
const dummyHash = () => (dummy ??= bcrypt.hash(randomBytes(18).toString("base64url"), BCRYPT_COST));

/** Always runs exactly one bcrypt comparison. */
export async function verifyPassword(password: string, hash: string | null): Promise<boolean> {
  const tooLong = Buffer.byteLength(password, "utf8") > MAX_BYTES;
  const ok = await bcrypt.compare(password, hash ?? (await dummyHash()));
  return ok && hash !== null && !tooLong;
}

/** Warms the dummy hash so the first unknown-email login isn't faster or slower than the rest. */
export const warmPasswords = () => void dummyHash();
