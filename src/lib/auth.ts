import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { env } from "./env";
import { unauthorized } from "./errors";
export const COOKIE = "sf_session";
export type SessionUser = { id: string; username: string; email: string };
function secret() { return new TextEncoder().encode(env().JWT_SECRET); }
export async function hashPassword(pw: string) { return bcrypt.hash(pw, 12); }
export async function verifyPassword(pw: string, hash: string) { return bcrypt.compare(pw, hash); }
export async function signToken(u: SessionUser) {
  return new SignJWT({ username: u.username, email: u.email })
    .setProtectedHeader({ alg: "HS256" }).setSubject(u.id)
    .setIssuedAt().setExpirationTime("7d").sign(secret());
}
export async function verifyToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.sub) return null;
    return { id: payload.sub, username: String(payload.username ?? ""), email: String(payload.email ?? "") };
  } catch { return null; }
}
export async function setSessionCookie(token: string) {
  const store = await cookies();
  store.set(COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7, secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE === "1" });
}
export async function clearSessionCookie() {
  const store = await cookies();
  store.set(COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
}
export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const raw = store.get(COOKIE)?.value;
  if (!raw) return null;
  return verifyToken(raw);
}
export async function requireUser(): Promise<SessionUser> {
  const u = await getSessionUser();
  if (!u) throw unauthorized();
  return u;
}
