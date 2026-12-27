// 내 사이트에서 보낸 요청만 읽고, 그 손님이 어디서 왔는지 정한다.
import { classify, cleanTag, hostOf, type Kind } from "./classify";

const BOT = /bot|crawl|spider|slurp|preview|lighthouse|headless|facebookexternalhit|kakaotalk-scrap/i;
export type Body = Record<string, unknown>;
export type From = { kind: Kind; source: string; medium: string; campaign: string; content: string; ref_host: string };

export const done = (status: number) => new Response(null, { status, headers: { "cache-control": "no-store" } });
export const isBot = (req: Request) => BOT.test(req.headers.get("user-agent") ?? "");
export const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export async function readBody(req: Request): Promise<{ body: Body; host: string } | Response> {
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").toLowerCase();
  let origin = "";
  try { origin = new URL(req.headers.get("origin") ?? "").host.toLowerCase(); } catch {}
  if (!origin || origin !== host) return done(403);
  const raw = await req.text();
  if (raw.length > 8000) return done(413);
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return done(400);
    return { body: parsed as Body, host };
  } catch { return done(400); }
}

export function pathOf(body: Body): string | null {
  const path = typeof body.path === "string" ? body.path.split(/[?#]/)[0].slice(0, 200) : "";
  return path.startsWith("/") && !/^\/admin(\/|$)/.test(path) ? path : null;
}

// inside: 이름표 없이 내 사이트 안에서 옮겨 다닌 것
export function fromOf(body: Body, host: string): From & { inside: boolean } {
  const source = cleanTag(body.source);
  let ref = hostOf(body.referrer).slice(0, 100);
  const own = ref === host.split(":")[0].replace(/^www\./, "");
  if (own) ref = "";
  return {
    ...classify(source, ref), ref_host: ref, inside: own && !source,
    medium: cleanTag(body.medium), campaign: cleanTag(body.campaign), content: cleanTag(body.content),
  };
}
