import { classify, cleanTag, hostOf } from "../../../../lib/inflow/classify";
import { saveVisit } from "../../../../lib/inflow/db";

const BOT = /bot|crawl|spider|slurp|preview|lighthouse|headless|facebookexternalhit|kakaotalk-scrap/i;
const done = (status: number) => new Response(null, { status, headers: { "cache-control": "no-store" } });

export async function POST(req: Request) {
  // 내 사이트에서 보낸 것만 받는다
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").toLowerCase();
  let origin = "";
  try { origin = new URL(req.headers.get("origin") ?? "").host.toLowerCase(); } catch {}
  if (!origin || origin !== host) return done(403);
  if (BOT.test(req.headers.get("user-agent") ?? "")) return done(204);

  const text = await req.text();
  if (text.length > 4000) return done(413);
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return done(400);
    body = parsed as Record<string, unknown>;
  } catch { return done(400); }

  const path = typeof body.path === "string" ? body.path.split(/[?#]/)[0].slice(0, 200) : "";
  if (!path.startsWith("/") || /^\/admin(\/|$)/.test(path)) return done(400);

  const source = cleanTag(body.source);
  const siteHost = host.split(":")[0].replace(/^www\./, "");
  let refHost = hostOf(body.referrer).slice(0, 100);
  if (refHost === siteHost) {
    if (!source) return done(204); // 내 사이트 안에서 옮겨 다닌 것
    refHost = "";
  }

  try {
    await saveVisit({
      path, ...classify(source, refHost), ref_host: refHost,
      medium: cleanTag(body.medium), campaign: cleanTag(body.campaign), content: cleanTag(body.content),
    });
    return done(204);
  } catch (error) {
    console.error("[유입 기록 실패]", error instanceof Error ? error.message : error);
    return done(500);
  }
}
