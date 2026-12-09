import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);
const SCRYPT_KEYLEN = 64;

export async function hashPassword(plainText) {
  if (typeof plainText !== "string" || plainText.length < 8) {
    throw new Error("Password must be at least 8 characters long.");
  }
  const salt = randomBytes(16).toString("hex");
  const derivedKey = await scryptAsync(plainText, salt, SCRYPT_KEYLEN);
  return `scrypt$${salt}$${Buffer.from(derivedKey).toString("hex")}`;
}

export async function verifyPassword(plainText, storedHash) {
  if (typeof plainText !== "string" || typeof storedHash !== "string") {
    return false;
  }
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const [, salt, hexKey] = parts;
  const expectedBuffer = Buffer.from(hexKey, "hex");
  const actualBuffer = Buffer.from(
    await scryptAsync(plainText, salt, expectedBuffer.length),
  );
  if (expectedBuffer.length !== actualBuffer.length) {
    return false;
  }
  return timingSafeEqual(expectedBuffer, actualBuffer);
}

export function generateOpaqueToken(bytes = 32) {
  return randomBytes(bytes).toString("base64url");
}

export function hashSessionToken(rawToken) {
  return createHash("sha256").update(String(rawToken)).digest("hex");
}
