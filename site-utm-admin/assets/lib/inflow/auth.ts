// 어드민 비밀번호 확인. 서버에서만 쓴다.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "inflow_admin";
const WEEK = 60 * 60 * 24 * 7;
export const MIN_LENGTH = 12;

// 비밀번호가 없거나 짧으면 어드민을 열지 않는다
function password(): string | null {
  const value = process.env.ADMIN_PASSWORD ?? "";
  return value.length >= MIN_LENGTH ? value : null;
}
export const isPasswordReady = () => password() !== null;

const digest = (value: string) => createHash("sha256").update(value).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));
const sign = (expires: string, key: string) =>
  createHmac("sha256", key).update(`inflow-admin:${expires}`).digest("hex");

export async function isLoggedIn(): Promise<boolean> {
  const key = password();
  const token = (await cookies()).get(COOKIE)?.value;
  if (!key || !token) return false;
  const [expires = "", mac = ""] = token.split(".");
  return Number(expires) > Date.now() && same(mac, sign(expires, key));
}

export async function logIn(input: string): Promise<boolean> {
  const key = password();
  if (!key || !same(input, key)) {
    await new Promise((r) => setTimeout(r, 1000)); // 마구 넣어 보는 것을 늦춘다
    return false;
  }
  const expires = String(Date.now() + WEEK * 1000);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires, key)}`, {
    httpOnly: true, sameSite: "lax", path: "/admin", maxAge: WEEK,
    secure: process.env.NODE_ENV === "production",
  });
  return true;
}

export async function logOut(): Promise<void> {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}
