import { call } from "./db";

// 어드민에서 고칠 글. 자주 바뀌는 것만 1~5개. 검색 제목, 글 제목, 첫 문장은 넣지 않는다(prd.md부터 고친다).
// 보이고 숨길 부분은 kind: "show"로 적는다. 예: { key: "event", label: "행사 안내", first: SHOW, kind: "show" }
export const SHOW = "보이기";
export const HIDE = "숨기기";
export const TEXTS: { key: string; label: string; first: string; kind?: "show" }[] = [
  { key: "notice", label: "맨 위 안내 한 줄", first: "" },
];

// 저장된 글. 못 읽으면 처음 글을 보여 줘서 사이트가 멈추지 않는다
export async function getTexts(fresh = false): Promise<Record<string, string>> {
  const saved: { key: string; value: string }[] = await (await call("site_texts?select=key,value", { method: "GET", keep: fresh ? undefined : 300 })).json();
  return Object.fromEntries(TEXTS.map((t) => [t.key, saved.find((x) => x.key === t.key)?.value ?? t.first]));
}
export async function saveText(key: string, value: string) {
  await call("site_texts?on_conflict=key", { body: { key, value, updated_at: new Date().toISOString() }, prefer: "resolution=merge-duplicates,return=minimal" });
}
