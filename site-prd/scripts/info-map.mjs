#!/usr/bin/env node
// 정보 지도: sources.md를 읽어 어떤 칸을 채웠고, 무엇이 비었고, 다음에 무엇을 물을지 보여 준다.
// 사용: node info-map.mjs [sources.md] [--prd prd.md] [--out info-map.html] [--open]
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { pathToFileURL } from "node:url";

const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : null;
};
const used = new Set(["--prd", "--out"].map((n) => argv.indexOf(n) + 1).filter(Boolean));
const src = argv.find((a, i) => !a.startsWith("--") && !used.has(i)) || "sources.md";
if (!fs.existsSync(src)) {
  console.error(`${src} 이 없어요. 소스를 모은 폴더에서 돌려 주세요.`);
  process.exit(1);
}
const out = opt("--out") || path.join(path.dirname(src), "info-map.html");
const read = (f) => fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "").replace(/<!--[\s\S]*?-->/g, "").replace(/\r\n/g, "\n");
const md = read(src);

// ── 정보 칸: references/info.md의 두 표와 같다. 한쪽을 고치면 다른 쪽도 고친다 ──
const KINDS = ["나를 소개", "가게 · 서비스", "수업 · 모임", "상품 소개", "모음"];
const SLOTS = [
  ["정체", "●●●●●", "처음 만난 사람에게 한 줄로 뭐라고 소개하세요?"],
  ["대상", "●●●●●", "어떤 분이 가장 만족하세요? 안 맞는 분은요?"],
  ["구성", "●●●●●", "돈을 내면 정확히 무엇을 받나요?"],
  ["가격", "○●●●–", "얼마이고, 무엇이 포함되나요?"],
  ["때", "○●●○○", "시간, 날짜, 걸리는 기간은요?"],
  ["곳", "○●●○–", "어디에서 하나요? 어디까지 되나요?"],
  ["방법", "○●●●○", "문의부터 끝날 때까지 순서가 어떻게 되나요?"],
  ["사례", "●●●○●", "기억에 남는 한 건을 말해 주세요. 어떤 분이었고 뭘 했나요?"],
  ["후기", "○○○○–", "사이트에 실어도 된다고 한 후기가 있나요?"],
  ["사람", "●○●○●", "이 일을 얼마나, 어떻게 해 오셨어요?"],
  ["차이", "○○○●○", "손님이 다른 곳과 고민할 때 뭐라고 말해 주세요?"],
  ["받은 질문", "○●●●○", "최근에 누가 뭐라고 물어봤어요?"],
  ["그림", "○○○●●", "직접 찍은 사진이 있나요?"],
  ["다음 행동", "●●●●●", "들어온 분이 딱 한 가지를 한다면요?"],
];
// 파는 것이 없을 때 어색한 질문만 바꾼다
const ASK = {
  "준비 중": { 대상: "어떤 분이 가장 먼저 쓰면 좋겠어요?", 구성: "무엇을 받게 되나요? 정해진 것까지만요.", 가격: "가격이 정해졌나요? 안 정해졌으면 비워 둘게요.", 때: "언제 시작할 예정인가요?", 사례: "만들면서 직접 해 보거나 시험한 일이 있나요?" },
  "나를 알려요": { 대상: "어떤 사람이나 회사가 연락하면 좋겠어요?", 구성: "어떤 일을 맡길 수 있나요?", 사례: "가장 보여 주고 싶은 작업 하나와 내가 맡은 역할은요?" },
};

// ── 읽기 ──
const clean = (s = "") => s.replace(/\\\|/g, "|").replace(/\*\*|`/g, "").trim();
const flat = (s = "") => s.replace(/[\s·・,.\-]/g, "");
function rows(text, name) {
  const lines = text.split("\n");
  const at = lines.findIndex((l) => l.startsWith("## ") && l.includes(name));
  if (at < 0) return [];
  let end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  if (end < 0) end = lines.length;
  return lines.slice(at, end).filter((l) => l.trim().startsWith("|")).slice(2)
    .map((l) => l.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).map(clean));
}
const head = (name) => clean((md.match(new RegExp(`^- ${name}:\\s*(.+)$`, "m")) || [])[1]);
const site = clean((md.match(/^# (.+)$/m) || [, "내 사이트"])[1]).replace(/\s*소스와 정보 지도$/, "");
const kindText = flat(head("사이트 종류")).replace(/^제품/, flat("상품 소개")); // 12월 27일까지 쓴 이름은 「제품」
const kind = KINDS.find((k) => kindText.startsWith(flat(k)));
const real = ["있어요", "준비 중", "나를 알려요"].find((r) => flat(head("실제로 있나")).startsWith(flat(r)));
const sources = rows(md, "모은 소스").filter((r) => /^S\d+/i.test(r[0])).map(([id, what, where, when, how]) => ({ id: id.toUpperCase(), what, where, when, how: how || "" }));
const picked = rows(md, "소스에서 뽑은 것").filter((r) => r[2]).map(([no, type, text, from, ok]) => ({ no, type, text, from, ok: ok || "아직" }));
const map = rows(md, "정보 지도").map(([slot, ask, text, from, state, place]) => ({ slot, ask, text: text || "", from: from || "", state: state || "물어볼 것", place: place || "" }));
const questions = rows(md, "손님 질문").filter((r) => r[1]).map(([no, q, from, need]) => ({ no, q, from: from || "", need: need || "" }));

const notes = [];
if (!kind) notes.push(`사이트 종류를 읽지 못했어요. ${KINDS.join(" / ")} 가운데 하나로 적어 주세요.`);
if (!real) notes.push("「실제로 있나」를 읽지 못했어요. 있어요 / 준비 중 / 나를 알려요 가운데 하나로 적어 주세요.");
if (!sources.length) notes.push("모은 소스가 없어요. 받은 질문 세 가지라도 「직접 말함」으로 적어 주세요.");
const waiting = picked.filter((p) => p.ok.startsWith("아직"));
if (waiting.length) notes.push(`아직 확인받지 않은 것이 ${waiting.length}개 있어요: ${waiting.map((p) => p.no).join(", ")}번`);

const ids = (s) => (s.match(/S\d+/gi) || []).map((x) => x.toUpperCase());
const known = new Map(sources.map((s) => [s.id, s]));
const at = Math.max(0, KINDS.indexOf(kind));
const slots = SLOTS.map(([slot, need, ask]) => {
  const m = map.find((x) => x.slot === slot) || { slot, text: "", from: "", state: "물어볼 것", place: "" };
  const level = [...need][at];
  const filled = /^(채움|예정)/.test(m.state);
  if (filled) {
    const from = ids(m.from);
    if (!m.text) notes.push(`「${slot}」은 ${m.state}인데 내용이 없어요.`);
    if (!from.length) notes.push(`「${slot}」에 출처가 없어요. 어느 소스에서 왔는지 S번호를 적어 주세요.`);
    for (const id of from) {
      if (!known.has(id)) notes.push(`「${slot}」의 출처 ${id}가 소스 표에 없어요.`);
      else if (/못 봄/.test(known.get(id).how)) notes.push(`「${slot}」의 출처 ${id}는 「못 봄」이에요.`);
      else if (/비슷한 곳/.test(known.get(id).how) && slot !== "받은 질문") notes.push(`「${slot}」을 비슷한 곳(${id})의 내용으로 채웠어요. 내 이야기로 바꿔 주세요.`);
    }
    if (!m.place) notes.push(`「${slot}」이 사이트 어디에 들어갈지 비어 있어요.`);
    if (real === "준비 중" && slot === "후기") notes.push("준비 중인데 후기가 채워져 있어요. 시험해 본 사람의 말이면 「사례」에 그렇게 적어 주세요.");
    if (real === "준비 중" && ["가격", "때"].includes(slot) && m.state.startsWith("채움")) notes.push(`준비 중이면 「${slot}」의 상태는 「예정」이에요.`);
  }
  if (m.state.startsWith("비움") && level === "●" && !m.text) notes.push(`꼭 필요한 「${slot}」을 비웠어요. 이유를 내용 칸에 적어 주세요.`);
  return { ...m, level, filled, ask2: (ASK[real] || {})[slot] || ask };
});
for (const m of map) if (m.slot && !SLOTS.some(([s]) => s === m.slot)) notes.push(`「${m.slot}」은 정보 칸 이름이 아니에요.`);
if (questions.length && questions.length !== 3) notes.push(`손님 질문이 ${questions.length}개예요. 3개로 맞춰 주세요.`);
for (const q of questions) {
  if (!/^(받음|찾아봄|짐작)/.test(q.from)) notes.push(`손님 질문 ${q.no}이 어디서 왔는지 적어 주세요(받음 / 찾아봄 / 짐작).`);
  for (const s of slots) if (q.need.split(/[,、]/).map((x) => x.trim()).includes(s.slot) && !s.filled) s.urgent = q.no;
}

// ── 다음에 물어볼 것: 손님 질문의 답 → 꼭 필요한 칸 → 있으면 좋은 칸 ──
const rank = (s) => (s.urgent ? 0 : s.level === "●" ? 1 : 2);
const todo = slots.filter((s) => !s.filled && s.level !== "–" && !s.state.startsWith("비움") && !(real === "준비 중" && s.slot === "후기")).sort((a, b) => rank(a) - rank(b));

// ── PRD와 견주기: 소스에 없는 숫자가 들어갔는지 ──
const prdFile = opt("--prd");
let strange = [];
if (prdFile) {
  if (!fs.existsSync(prdFile)) {
    console.error(`${prdFile} 이 없어요.`);
    process.exit(1);
  }
  const UNIT = /\d[\d,.]*\s*(?:만\s*|천\s*|억\s*)?(?:원|명|인|년|개월|월|주|일|박|시간|분|시|회|번|개|곳|건|평|%|퍼센트|점|층|km|cm|kg|g|ml)/g;
  const norm = (s) => s.replace(/[\s,]/g, "");
  const parts = read(prdFile).split(/^## /m).filter((p) => /^(1\. 한 줄|2\. 손님 질문|3\. 페이지|4\. 글자로|5\. 믿을|6\. 자주)/.test(p));
  const rule = (read(prdFile).match(/^- 검색 (?:제목|설명)\([a-z]+\):.*$/gm) || []).join("\n");
  // 표의 줄 번호와 제목 번호는 숫자로 세지 않는다
  const text = [...parts, rule].join("\n").replace(/^\|\s*\d+\s*\|/gm, "|").replace(/질문\s*\d+의 답|답\s*\d+|[1-9]번\s*표/g, "");
  // 왼쪽 경계: 「19만 원」 안의 「9만 원」을 있는 것으로 보지 않는다
  const base = norm(md);
  const has = (n) => new RegExp(`(?<![\\d.])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(base);
  strange = [...new Set((text.match(UNIT) || []).map((x) => x.trim()))].filter((x) => !has(norm(x)));
}

// ── 화면 ──
const esc = (s = "") => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const need = slots.filter((s) => s.level === "●");
const done = need.filter((s) => s.filled).length;
const LEVEL = { "●": "꼭", "○": "있으면 좋아요", "–": "안 넣어요" };
const html = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(site)} · 정보 지도</title>
<style>
:root{--ink:#0a0a0a;--lime:#e2e545;--mute:#5f5f5b;--line:#e3e3df}
*{box-sizing:border-box;margin:0}
body{font:16px/1.65 Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:var(--ink);background:#fff;word-break:keep-all;overflow-wrap:anywhere}
main,header div{max-width:1040px;margin:0 auto;padding:0 20px}
header{background:var(--ink);color:#fff;padding:40px 0 34px}
h1{font-size:29px;line-height:1.35;letter-spacing:-.02em}
header p{color:#ccc;margin-top:8px}
header b{color:var(--lime)}
section{padding:38px 0;border-bottom:1px solid var(--line)}
section:last-child{border:0}
h2{font-size:22px;line-height:1.4;letter-spacing:-.02em}
.lead{color:var(--mute);margin:4px 0 18px;max-width:700px}
.map{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.cell{border:1px solid var(--line);border-radius:10px;padding:14px 16px}
.cell.on{background:var(--lime);border-color:var(--lime)}
.cell.must:not(.on){border:2px dashed var(--ink)}
.cell.off{color:#8a8a85}
.cell h3{font-size:17px;display:flex;justify-content:space-between;gap:8px}
.cell h3 small{font-size:13px;font-weight:500}
.cell p{font-size:15px;margin-top:4px}
.cell .to{font-size:14px;border-top:1px solid #0002;margin-top:10px;padding-top:8px}
ol.ask{padding-left:22px}
ol.ask li{padding:6px 0}
table{width:100%;border-collapse:collapse;font-size:15px}
th,td{text-align:left;vertical-align:top;padding:10px 12px 10px 0;border-bottom:1px solid var(--line)}
th{font-size:14px;color:var(--mute)}
.scroll{overflow-x:auto}
.fix{border:2px solid #b42318;border-radius:12px;padding:16px 20px;margin-top:26px}
.fix li{margin-left:18px}
@media(max-width:820px){.map{grid-template-columns:1fr 1fr}}
@media(max-width:560px){.map{grid-template-columns:1fr}h1{font-size:25px}}
</style></head><body>
<header><div><h1>${esc(site)}, 이만큼 채웠어요</h1><p>꼭 필요한 정보 ${need.length}칸 가운데 <b>${done}칸</b> · 소스 ${sources.length}개 · ${esc(kind || "종류 미정")} · ${esc(real || "상품 상태 미정")}</p></div></header>
<main>
${notes.length || strange.length ? `<div class="fix"><b>고칠 곳</b><ul>${[...strange.map((x) => `PRD의 「${x}」이 소스에 없어요. 지우거나 어디서 왔는지 적어 주세요.`), ...notes].map((n) => `<li>${esc(n)}</li>`).join("")}</ul></div>` : ""}
<section><h2>정보 지도</h2><p class="lead">노란 칸은 소스로 채운 것, 점선 칸은 꼭 필요한데 비어 있는 것이에요. 칸 아래에는 사이트 어디에 들어가는지 적혀 있어요.</p>
<div class="map">${slots.map((s) => `<div class="cell ${s.filled ? "on" : s.level === "–" || s.state.startsWith("비움") ? "off" : ""} ${s.level === "●" && !s.state.startsWith("비움") ? "must" : ""}"><h3>${esc(s.slot)}<small>${s.filled ? esc(s.state) : s.state.startsWith("비움") ? "비움" : LEVEL[s.level]}</small></h3><p>${esc(s.text || (s.level === "–" ? "이 종류의 사이트에는 필요 없어요" : "아직 비어 있어요"))}</p>${s.filled ? `<p class="to">${esc(s.place || "자리 미정")} · ${esc(s.from)}</p>` : ""}</div>`).join("")}</div></section>
${todo.length ? `<section><h2>다음에 물어볼 것</h2><p class="lead">손님 질문의 답에 필요한 칸부터 다섯 개까지 물어요.</p><ol class="ask">${todo.slice(0, 5).map((s) => `<li><b>${esc(s.slot)}</b> ${esc(s.ask2)}${s.urgent ? ` (손님 질문 ${esc(s.urgent)}의 답에 필요해요)` : ""}</li>`).join("")}</ol></section>` : ""}
${questions.length ? `<section><h2>손님 질문 3개는 여기서 왔어요</h2><p class="lead">「짐작」은 매주 측정하면서 실제 검색어로 바꿔 가요.</p><div class="scroll"><table><tr><th>손님이 묻는 말</th><th>어디서 왔나</th><th>답에 필요한 칸</th></tr>${questions.map((q) => `<tr><td><b>${esc(q.q)}</b></td><td>${esc(q.from)}</td><td>${esc(q.need)}</td></tr>`).join("")}</table></div></section>` : ""}
<section><h2>모은 소스</h2><div class="scroll"><table><tr><th>번호</th><th>무엇</th><th>언제 것</th><th>어떻게 봤나</th></tr>${sources.map((s) => `<tr><td><b>${esc(s.id)}</b></td><td>${esc(s.what)}</td><td>${esc(s.when)}</td><td>${esc(s.how)}</td></tr>`).join("")}</table></div></section>
</main></body></html>
`;
fs.writeFileSync(out, html);

console.log(`정보 지도: ${path.resolve(out)}`);
console.log(`꼭 필요한 칸 ${done}/${need.length} · 소스 ${sources.length}개 · 확인받은 것 ${picked.length - waiting.length}/${picked.length}`);
if (todo.length) console.log(`\n다음에 물어볼 것\n${todo.slice(0, 5).map((s, i) => `${i + 1}. [${s.slot}] ${s.ask2}${s.urgent ? ` ← 손님 질문 ${s.urgent}` : ""}`).join("\n")}`);
if (prdFile) console.log(strange.length ? `\n소스에 없는 숫자가 PRD에 있어요: ${strange.join(", ")}` : "\nPRD의 숫자가 모두 소스에 있어요.");
if (notes.length) console.log(`\n고칠 곳 ${notes.length}개\n- ${notes.join("\n- ")}`);
if (argv.includes("--open")) {
  const [cmd, args] = process.platform === "darwin" ? ["open", [out]] : process.platform === "win32" ? ["cmd", ["/c", "start", "", pathToFileURL(path.resolve(out)).href]] : ["xdg-open", [out]];
  execFile(cmd, args, () => {});
}
