// Supabase와 말하는 곳. 서버에서만 쓴다.
import type { Kind } from "./classify";

export type Visit = {
  path: string; kind: Kind; source: string;
  medium: string; campaign: string; content: string; ref_host: string;
};
export type Summary = {
  total: number;
  kinds: { kind: Kind; visits: number }[];
  sources: { kind: Kind; source: string; medium: string; visits: number; last: string }[];
  campaigns: { campaign: string; source: string; medium: string; content: string; visits: number }[];
  ai_pages: { path: string; source: string; visits: number }[];
  recent: { visited_at: string; path: string; kind: Kind; source: string; medium: string; campaign: string }[];
};

type Options = { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown; prefer?: string; keep?: number };

// keep: 몇 초 동안 다시 묻지 않을지. 적지 않으면 늘 새로 읽는다
export async function call(path: string, { method = "POST", body, prefer, keep }: Options = {}): Promise<Response> {
  if (typeof window !== "undefined") throw new Error("서버에서만 쓸 수 있어요");
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !key) throw new Error("SUPABASE_URL 또는 SUPABASE_SECRET_KEY가 비어 있어요");

  const headers: Record<string, string> = { apikey: key, "content-type": "application/json" };
  // 예전 열쇠(eyJ…)만 Authorization에도 넣는다. 새 열쇠(sb_secret_…)는 apikey에만 넣어야 한다.
  if (key.startsWith("eyJ")) headers.authorization = `Bearer ${key}`;
  if (prefer) headers.prefer = prefer;

  const res = await fetch(`${url}/rest/v1/${path}`, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body),
    ...(keep ? { next: { revalidate: keep } } : { cache: "no-store" as const }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res;
}

export async function saveVisit(visit: Visit): Promise<void> {
  await call("visits", { body: visit, prefer: "return=minimal" });
}

export async function getSummary(days: number): Promise<Summary> {
  return (await call("rpc/visit_summary", { body: { p_days: days } })).json();
}
