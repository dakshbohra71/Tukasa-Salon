import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/*
 * Simple shared-password admin. Set ADMIN_PASSWORD (and optionally ADMIN_SESSION_SECRET) in the
 * environment. The session cookie is an HMAC of an expiry timestamp, so it can't be forged.
 */

const COOKIE = "tukasa_admin";
const TTL_MS = 12 * 60 * 60 * 1000;

export const adminEnabled = () => Boolean(process.env.ADMIN_PASSWORD);
const secret = () => process.env.ADMIN_SESSION_SECRET || `tukasa:${process.env.ADMIN_PASSWORD}`;
const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("base64url");

export function checkPassword(input: string) {
  const expected = process.env.ADMIN_PASSWORD ?? "";
  const a = Buffer.from(sign(input));
  const b = Buffer.from(sign(expected));
  return expected.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

export async function startSession() {
  const exp = String(Date.now() + TTL_MS);
  (await cookies()).set(COOKIE, `${exp}.${sign(exp)}`, {
    httpOnly: true,
    secure: Boolean(process.env.VERCEL),
    sameSite: "lax",
    path: "/admin",
    maxAge: TTL_MS / 1000,
  });
}

export async function endSession() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}

export async function isAdmin() {
  if (!adminEnabled()) return false;
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return false;
  const [exp, sig] = v.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(exp));
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin");
}
