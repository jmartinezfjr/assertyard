import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt) as (password: string, salt: Buffer, length: number) => Promise<Buffer>;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, 32);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, key] = stored.split(":").map((part) => Buffer.from(part, "hex"));
  if (!salt || key?.length !== 32) return false;
  return timingSafeEqual(await derive(password, salt, 32), key);
}

export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");

/** Tokens and IP addresses are stored only as hashes. */
export const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");
