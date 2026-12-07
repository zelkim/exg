import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";

/**
 * Tamper-proof tokens: `base64url(json).base64url(hmac)`. The HMAC key is
 * derived from BETTER_AUTH_SECRET plus a purpose string, so a token minted for
 * one purpose can never be replayed as another. Payloads are readable, not
 * secret; what matters is that the server only accepts data it produced.
 */
const mac = (purpose: string, body: string) =>
  createHmac("sha256", `${env.authSecret}:${purpose}`).update(body).digest("base64url");

export function signPayload(purpose: string, payload: unknown): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${mac(purpose, body)}`;
}

export function verifyPayload<T>(purpose: string, token: unknown): T | null {
  if (typeof token !== "string" || token.length > 8192) return null;
  const dot = token.indexOf(".");
  if (dot <= 0 || dot !== token.lastIndexOf(".")) return null;
  const body = token.slice(0, dot);
  const given = Buffer.from(token.slice(dot + 1), "base64url");
  const expected = Buffer.from(mac(purpose, body), "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}
