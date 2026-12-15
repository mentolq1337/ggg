import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { check } from "./validation.js";

const derive = promisify(scrypt);
const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, 32, options);
  return `scrypt:${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function newPassword(password) {
  check(typeof password === "string" && password.trim().length >= 10 && password.length <= 128,
    "Bruk et passord med 10–128 tegn.");
  return hashPassword(password);
}

export async function matches(password, stored) {
  if (typeof password !== "string" || !password || password.length > 128) return false;
  const [method, salt, digest] = (stored ?? "").split(":");
  if (method !== "scrypt" || !salt || !digest) return false;
  try {
    const key = await derive(password, Buffer.from(salt, "hex"), 32, options);
    const expected = Buffer.from(digest, "hex");
    return expected.length === key.length && timingSafeEqual(key, expected);
  } catch {
    return false;
  }
}
