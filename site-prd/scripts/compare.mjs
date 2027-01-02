#!/usr/bin/env node
// 비교 화면: prd.md를 읽어 「그냥 PRD와 무엇이, 왜 달라졌나」를 한 장(prd-compare.html)으로 보여 준다.
// 사용: node compare.mjs [prd.md] [--out prd-compare.html] [--open]
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { pathToFileURL } from "node:url";

const argv = process.argv.slice(2);
const outAt = argv.indexOf("--out");
const src = argv.find((a, i) => !a.startsWith("--") && !(outAt >= 0 && i === outAt + 1)) || "prd.md";
if (!fs.existsSync(src)) {
  console.error(`${src} 이 없어요. PRD를 쓴 폴더에서 돌려 주세요.`);
  process.exit(1);
}
const out = outAt >= 0 && argv[outAt + 1] ? argv[outAt + 1] : path.join(path.dirname(src), "prd-compare.html");
const md = fs.readFileSync(src, "utf8").replace(/^\uFEFF/, "").replace(/<!--[\s\S]*?-->/g, "").replace(/\r\n/g, "\n");

// ── prd.md 읽기 ──
const clean = (s = "") => s.replace(/\\\|/g, "|").replace(/\*\*|`/g, "").trim();
function section(name, level = 2) {
  const lines = md.split("\n");
  const mark = "#".repeat(level) + " ";
  const at = lines.findIndex((l) => l.startsWith(mark) && l.includes(name));
  if (at < 0) return "";
  let end = lines.findIndex((l, i) => i > at && /^#+ /.test(l) && l.match(/^#+/)[0].length <= level);
  if (end < 0) end = lines.length;
  return lines.slice(at + 1, end).join("\n");
}
function table(text) {
  const rows = text.split("\n").filter((l) => l.trim().startsWith("|"));
  return rows.slice(2).map((l) => l.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).map(clean));
}
const site = clean((md.match(/^# (.+)$/m) || [, "내 사이트"])[1]).replace(/\s*PRD$/, "");
const intro = section("한 줄 소개").split("\n").map(clean).find((l) => l && !l.startsWith("-")) || "";
const diff = table(section("그냥 PRD와 달라진 것")).map(([what, kind, plain, now, why]) => ({ what, kind, plain, now, why }));
const same = clean((section("그냥 PRD와 달라진 것").match(/^그냥 PRD와 똑같이 정한 것:\s*(.+)$/m) || [])[1]);
const questions = table(section("손님 질문")).map(([, q, a, from]) => ({ q, a, from }));
const heads = table(section("페이지 구조")).map((r) => r[1]);
const rules = section("검색과 AI가 읽게 만드는 조건");
const title = clean((rules.match(/검색 제목\(title\):\s*(.+)/) || [])[1]);
const desc = clean((rules.match(/검색 설명\(description\):\s*(.+)/) || [])[1]);
const titleWords = table(section("검색 제목에 넣은 말", 3));
const descWords = table(section("검색 설명에 넣은 말", 3));
const places = table(section("알릴 곳")).filter((r) => r[0]);
const row = (name) => diff.find((d) => d.what === name) || {};

// ── 스스로 살펴보기 ──
const flat = (s = "") => s.replace(/[\s?？.。!]/g, "");
const notes = [];
if (!diff.length) notes.push("「그냥 PRD와 달라진 것」 표가 없어요.");
for (const d of diff) {
  if (!d.plain || !d.now || !d.why) notes.push(`비교표의 「${d.what}」 줄에 빈칸이 있어요.`);
  else if (/최적화|SEO에 좋|노출에 유리|검색에 유리/.test(d.why)) notes.push(`「${d.what}」의 이유에 손님이 없어요. 누구의 어떤 말에 맞췄는지로 바꿔 주세요.`);
}
for (const n of ["검색 제목", "검색 설명", "글 제목", "첫 문장"]) if (diff.length && !row(n).now) notes.push(`비교표에 「${n}」 줄이 없어요.`);
if (!title) notes.push("검색 제목이 비어 있어요.");
else {
  if (title.length > 60) notes.push(`검색 제목이 ${title.length}자예요. 60자 안으로 줄여 주세요.`);
  if (row("검색 제목").now && flat(row("검색 제목").now) !== flat(title)) notes.push("비교표의 검색 제목이 7번의 검색 제목과 달라요.");
  for (const [w] of titleWords) if (w && !w.startsWith("뺀 말") && !flat(title).includes(flat(w))) notes.push(`「${w}」는 검색 제목에 없는 말이에요.`);
  if (!titleWords.length) notes.push("검색 제목에 넣은 말의 이유가 없어요.");
}
if (!desc) notes.push("검색 설명이 비어 있어요.");
else {
  if (desc.length < 80 || desc.length > 150) notes.push(`검색 설명이 ${desc.length}자예요. 80~150자가 알맞아요.`);
  if (row("검색 설명").now && flat(row("검색 설명").now) !== flat(desc)) notes.push("비교표의 검색 설명이 7번의 검색 설명과 달라요.");
}
if (questions.length !== 3) notes.push(`손님 질문이 ${questions.length}개예요. 3개로 맞춰 주세요.`);
questions.forEach(({ q, a }, i) => {
  if (!heads.some((h) => flat(h) === flat(q))) notes.push(`손님 질문 ${i + 1}이 글 제목(H2)에 없어요.`);
  if (!a || a.startsWith("✎")) notes.push(`손님 질문 ${i + 1}의 답이 비어 있어요.`);
});

// ── 화면 ──
const esc = (s = "") => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tag = (k = "") => k.split("·").map((x) => x.trim()).filter(Boolean).map((x) => `<span class="tag ${{ AEO: "aeo", GEO: "geo" }[x] || ""}">${esc(x)}</span>`).join(" ");
const result = (label, t, d, on) => `<div class="result ${on ? "on" : ""}"><small>${label}</small><b>${esc(t || "정하지 않음")}</b><p>${esc(d || "정하지 않음")}</p></div>`;
const words = (list) => `<dl class="words">${list.map(([w, y]) => `<div class="${w.startsWith("뺀 말") ? "out" : ""}"><dt>${esc(w)}</dt><dd>${esc(y)}</dd></div>`).join("")}</dl>`;

const html = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(site)} · 그냥 PRD와 달라진 것</title>
<style>
:root{--ink:#0a0a0a;--lime:#e2e545;--mute:#5f5f5b;--line:#e3e3df}
*{box-sizing:border-box;margin:0}
body{font:16px/1.65 Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:var(--ink);background:#fff;word-break:keep-all;overflow-wrap:anywhere}
main,header div{max-width:1040px;margin:0 auto;padding:0 20px}
header{background:var(--ink);color:#fff;padding:44px 0 38px}
h1{font-size:30px;line-height:1.35;letter-spacing:-.02em}
header p{color:#ccc;margin-top:8px}
section{padding:42px 0;border-bottom:1px solid var(--line)}
section:last-child{border:0}
h2{font-size:22px;line-height:1.4;letter-spacing:-.02em;margin-bottom:6px}
.lead{color:var(--mute);margin-bottom:20px;max-width:700px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.result{border:1px solid var(--line);border-radius:12px;padding:18px 20px;color:var(--mute)}
.result.on{border:2px solid var(--ink);color:var(--ink)}
.result small{display:block;font-size:13px;margin-bottom:8px}
.result b{display:block;font-size:19px;line-height:1.4;color:#1a3fb0;font-weight:600;margin-bottom:4px}
.result:not(.on) b{color:var(--mute)}
.result p{font-size:15px}
.words{display:grid;gap:8px;margin-top:18px}
.words div{display:grid;grid-template-columns:minmax(110px,240px) 1fr;gap:16px;align-items:start}
.words dt{background:var(--lime);border-radius:7px;padding:4px 11px;font-weight:700;justify-self:start}
.words .out dt{background:none;border:1px dashed #999;color:var(--mute);font-weight:500}
.words dd{padding-top:4px}
.change{border-top:1px solid var(--line);padding:18px 0;display:grid;grid-template-columns:150px 1fr 1fr;gap:6px 20px}
.change h3{font-size:16px}
.tag{display:inline-block;font-size:12px;font-weight:700;border:1px solid var(--ink);border-radius:5px;padding:0 7px;margin-top:4px}
.tag.aeo{background:var(--lime)}
.tag.geo{background:var(--ink);color:#fff}
.change small{display:block;font-size:13px;color:var(--mute)}
.change .was{color:var(--mute)}
.change .now{font-weight:600}
.change .why{grid-column:2/-1;background:#f8f8dc;border-radius:8px;padding:9px 13px;font-size:15px;margin-top:6px}
.qa{border-left:4px solid var(--lime);padding:2px 0 2px 16px;margin-top:16px}
.qa h3{font-size:17px;line-height:1.45}
.note{font-size:14px;color:var(--mute);margin-top:16px}
.fix{border:2px solid #b42318;border-radius:12px;padding:16px 20px;margin-top:26px}
.fix li{margin-left:18px}
@media(max-width:720px){.two,.change{grid-template-columns:1fr}.change .why{grid-column:auto}.words div{grid-template-columns:1fr;gap:2px}h1{font-size:25px}}
</style></head><body>
<header><div><h1>${esc(site)}, 그냥 PRD와 이렇게 달라졌어요</h1><p>${esc(intro)}</p></div></header>
<main>
${notes.length ? `<div class="fix"><b>아직 다듬을 곳</b><ul>${notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul></div>` : ""}
<section><h2>검색 결과에서 보이는 모습</h2><p class="lead">같은 사이트라도 제목과 설명에 따라 손님이 알아보는 정도가 달라요.</p>
<div class="two">${result("그냥 PRD였다면", row("검색 제목").plain, row("검색 설명").plain)}${result("이 PRD", title, desc, true)}</div>
<p class="note">모양을 보여 주는 예시예요. 실제로는 검색엔진이 제목이나 설명을 다르게 보여 줄 수 있어요.</p></section>
<section><h2>검색 제목에 왜 이 말을 넣었나요</h2><p class="lead">낱말마다 보고 쓴 손님이 있어요.</p>${words(titleWords)}</section>
${descWords.length ? `<section><h2>검색 설명은 이런 궁금증에 답해요</h2><p class="lead">누를지 말지 정하는 손님이 궁금해할 것들이에요.</p>${words(descWords)}</section>` : ""}
<section><h2>하나씩 견줘 보기</h2><p class="lead">SEO는 검색 결과에 뜰 제목과 설명을 정하는 일, AEO는 손님이 묻는 말에 바로 답하는 일, GEO는 AI가 가져다 쓸 내용을 글자로 넣는 일이에요.</p>
${diff.map((d) => `<div class="change"><div><h3>${esc(d.what)}</h3>${tag(d.kind)}</div><div class="was"><small>그냥 PRD였다면</small>${esc(d.plain)}</div><div class="now"><small>이 PRD</small>${esc(d.now)}</div><p class="why">${esc(d.why)}</p></div>`).join("")}
${same ? `<p class="note">그냥 PRD와 똑같이 정한 것: ${esc(same)}</p>` : ""}</section>
<section><h2>손님 질문이 사이트의 글이 돼요</h2><p class="lead">질문은 글 제목으로, 답은 바로 아래 첫 문장으로 들어가요. 공개한 뒤에는 같은 질문을 매일 AI에 물어봐요.</p>
${questions.map(({ q, a, from }) => `<div class="qa"><h3>${esc(q)}</h3><p>${esc(a)}</p>${from ? `<p class="note" style="margin-top:4px">어디서 왔나: ${esc(from)}</p>` : ""}</div>`).join("")}</section>
${places.length ? `<section><h2>알린 곳은 어드민에서 다시 만나요</h2><p class="lead">자리마다 이름표가 달라서 어디에서 왔는지 나눠 볼 수 있어요.</p>${words(places.map(([p, u]) => [p, u || ""]))}</section>` : ""}
<p class="note" style="padding-bottom:50px">이렇게 쓴다고 검색 순위나 AI 답변에 나오는 것이 정해지지는 않아요. 찾는 말과 맞고, 읽고 가져다 쓰기 쉬운 상태로 만드는 거예요.</p>
</main></body></html>
`;
fs.writeFileSync(out, html);
console.log(`비교 화면: ${path.resolve(out)}`);
console.log(notes.length ? `다듬을 곳 ${notes.length}개\n- ${notes.join("\n- ")}` : "빠진 이유 없이 다 적혀 있어요.");
if (argv.includes("--open")) {
  const [cmd, args] = process.platform === "darwin" ? ["open", [out]] : process.platform === "win32" ? ["cmd", ["/c", "start", "", pathToFileURL(path.resolve(out)).href]] : ["xdg-open", [out]];
  execFile(cmd, args, () => {});
}
