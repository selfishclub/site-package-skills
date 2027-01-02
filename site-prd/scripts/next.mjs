#!/usr/bin/env node
// 다음 할 일: 폴더에 남은 파일을 보고 지금 몇 단계인지, 바로 무엇을 할지 알려 준다. 파일을 고치지 않는다.
// 사용: node next.mjs [폴더]
import fs from "node:fs";
import path from "node:path";

const dir = process.argv[2] || ".";
const at = (f) => path.join(dir, f);
const has = (f) => fs.existsSync(at(f));
const read = (f) => (has(f) ? fs.readFileSync(at(f), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n") : "");
const SHOWN = "내 컴퓨터에서 열리는 주소와 「고치고 싶은 곳이 있나요? 없으면 인터넷에 공개할까요?」. 공개 전에 꼭 필요한 것이 비어 있으면 그것 하나만 묻는다";
const NAMES = ["", "정하기", "소스 모으기", "정보 채우기", "PRD 쓰기", "사이트 만들기", "공개하고 이어 가기"];

function say(step, now, end) {
  console.log(`지금 ${step}단계 · ${NAMES[step]}\n\n바로 할 일\n${now.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n\n이번 답의 끝: ${end}`);
  console.log("\n「다음 단계로 갈까요?」라고 묻거나 단계 이름만 알리고 멈추지 않는다.");
  if (step <= 3) console.log("사용자의 답을 받은 뒤라면 마지막 답에 「SEO에는 …」 「AEO에는 …」 「GEO에는 …」 「그냥 PRD였다면 …」을 그 사람의 문구로 꼭 쓴 다음 질문한다(references/reflect.md).");
  if (step === 4 || step === 5) console.log("사이트를 보여 줄 때 reflect.md의 「모아서 보여 주기」 표를 SEO, AEO, GEO 셋 다 채운다. 그림은 references/design.md 3번대로 넣는다. 소개하는 글, 그림, 버튼 하나만 만든다.");
  process.exit(0);
}

const md = read("sources.md");
const clean = (s = "") => s.replace(/\*\*|`/g, "").trim();
const head = (name) => clean((md.match(new RegExp(`^- ${name}:[ \\t]*(.*)$`, "m")) || [])[1]).replace(/^\(.*\)$/, "");
function rows(name) {
  const part = md.split(/^## /m).find((p) => p.split("\n")[0].includes(name)) || "";
  return part.split("\n").filter((l) => l.trim().startsWith("|")).slice(2)
    .map((l) => l.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).map(clean));
}

// ── 이미 공개한 사이트를 고칠 때: references/existing.md 순서 ──
const old = /^https?:\/\//.test(head("이미 있는 사이트")) && !has("prd.md");
const tell = (title, now, end) => { console.log(`이미 있는 사이트 고치기 · ${title}\n\n바로 할 일\n${now.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n\n이번 답의 끝: ${end}`); process.exit(0); };
if (old && has("site-fix.md")) {
  const left = read("site-fix.md").split("\n").filter((l) => /^- \[ \]/.test(l)).map((l) => l.replace(/^- \[ \]\s*/, ""));
  if (left.length) tell("하나씩 고치기", [`다음 것: ${left[0]}`, "references/existing.md 5번대로 고치고 바꾼 앞뒤를 보여 준다", "고쳤으면 site-fix.md의 칸을 [x]로 바꾼다"], "바꾼 앞뒤와 「올릴까요?」. 아직 고르지 않았으면 「1번부터 고쳐 볼까요?」");
  tell("이어 가기", ["구글과 네이버에 등록했는지 묻고 site-index-measure로 잇는다"], "등록했는지 묻는 질문");
}

// ── 만들기 뒤: 앞 단계의 표보다 실제 파일을 먼저 믿는다 ──
if (has("prd.md") && has("package.json")) {
  const live = /^- 공개 확인:[ \t]*https?:\/\//m.test(read("prd.md"));
  if (live) say(6, ["공개 주소를 site-index-measure로 이어서 구글과 네이버에 등록한다", "등록이 끝났으면 site-utm-admin으로 어떤 어드민이 필요한지부터 묻는다"], "이어서 할 일의 첫 질문이나 첫 설명");
  if (has(".next/BUILD_ID")) say(5, ["references/build.md의 「보여 주기 전 확인」 가운데 남은 것을 끝낸다", "첫 화면을 소스/화면/에 찍어 남기고, prd.md(계획서)를 짚은 뒤 내 컴퓨터에서 띄운 주소와 달라진 것 세 가지를 보여 준다", "고칠 것이 없다고 하면 6단계로 간다. 깃허브를 거치지 않고 references/deploy.md대로 바로 올린다"], SHOWN);
  say(5, ["references/build.md를 읽고 prd.md의 글을 빠짐없이 화면으로 만든다", "npm run build가 끝까지 되는지 본다", "띄워서 확인하고 주소를 보여 준다"], SHOWN);
}
if (has("prd.md")) {
  say(5, ["info-map.mjs --prd와 compare.mjs를 아직 안 돌렸으면 돌린다", "모은 것과 달라진 것 세 가지를 짧게 말한다", "허락을 다시 묻지 말고 start-site.mjs로 사이트 뼈대를 만든 뒤 build.md대로 끝까지 만든다"], SHOWN);
}

// ── 만들기 전 ──
if (!md) say(1, ["이미 공개한 사이트가 있다고 했으면 references/existing.md를 읽고 주소부터 받는다", "아니면 references/interview.md 1단계를 읽고 어떤 사이트인지부터 묻는다"], "1-1 질문이나 사이트 주소를 달라는 말");
const missing = ["사이트 종류", "실제로 있나", "보여 줄 하나"].filter((n) => !head(n));
if (missing.length) say(1, [`아직 안 정한 것을 묻는다: ${missing.join(", ")}`], `「${missing[0]}」를 정하는 질문`);

const sources = rows("모은 소스").filter((r) => /^S\d+/i.test(r[0]));
const reading = sources.filter((r) => /읽는 중/.test(r[4] || ""));
const picked = rows("소스에서 뽑은 것").filter((r) => r[2]);
const waiting = picked.filter((r) => !/^(맞아요|고침|빼요)/.test(r[4] || ""));
if (!picked.length) say(2, [sources.length ? "적어 둔 소스를 읽고 사실, 사례, 받은 질문, 손님의 말, 말투로 뽑는다" : "references/sources.md를 읽고 소스를 받는다", "뽑은 것을 번호로 보여 준다"], sources.length ? "「틀렸거나 빼고 싶은 번호가 있나요? 다 맞으면 「맞아요」라고 해 주세요」" : "소스를 달라는 질문");
if (waiting.length) {
  const now = [`확인받지 않은 ${waiting.length}개를 보여 주고 한 번에 확인받는다 (${waiting.map((r) => r[0]).join(", ")}번)`];
  if (reading.length) now.unshift(`읽는 중인 소스 ${reading.map((r) => r[0]).join(", ")}를 끝낸다. 10분이 넘었으면 거기까지만 쓰고 「못 봄」으로 적는다`);
  now.push("사용자가 이미 맞다고 답했으면 확인 칸을 고치고, 같은 답에서 3단계로 들어간다");
  say(2, now, "「틀렸거나 빼고 싶은 번호가 있나요? 다 맞으면 「맞아요」라고 해 주세요」");
}

const slots = rows("정보 지도").filter((r) => r[0]);
if (!slots.length) say(3, ["references/info.md를 읽고 확인받은 소스로 정보 칸을 먼저 채운다", "info-map.mjs sources.md --open으로 지도를 보여 준다", "채운 칸 수를 한 줄로 말한다"], "3-1 손님 한 명을 정하는 질문");
if (old) {
  const ask = [];
  if (!head("손님 한 명")) ask.push("손님 한 명(3-1)");
  if (rows("손님 질문").filter((r) => r[1]).length !== 3) ask.push("단계마다 질문을 뽑아 3개 고르기(3-2)");
  if (ask.length) tell("손님과 질문 정하기", [`남은 것을 하나씩 묻는다: ${ask.join(" → ")}`, "질문마다 지금 사이트에 답하는 글이 있는지 같이 말한다"], "남은 것 가운데 첫 질문 하나");
  tell("고칠 곳 정리하기", ["references/existing.md 4번 형식으로 site-fix.md를 쓴다", "잘 되어 있는 것, 빠진 내용, 고칠 순서를 짧게 보여 준다"], "「1번부터 고쳐 볼까요?」");
}
if (!/^네/.test(head("만들기 확인"))) {
  const left = [];
  if (!head("손님 한 명")) left.push("손님 한 명(3-1)");
  if (rows("손님 질문").filter((r) => r[1]).length !== 3) left.push("손님 질문 3개(3-2)");
  const empty = slots.filter((r) => /^물어볼 것/.test(r[4] || "")).map((r) => r[0]);
  if (empty.length) left.push(`빈칸 다섯 개까지(3-3): ${empty.join(", ")}`);
  for (const [n, no] of [["할 일 하나", "3-4"], ["분위기", "3-5"], ["알릴 곳", "3-6"], ["사이트 주소", "3-7"]]) if (!head(n)) left.push(`${n}(${no})`);
  if (!left.length) say(3, ["3-8의 여덟 줄을 보여 준다", "「네」를 받으면 「만들기 확인: 네」로 적고 PRD와 사이트를 이어서 만든다"], "「이대로 만들까요? 「네」라고 하시면 PRD를 쓰고 사이트까지 이어서 만들게요」");
  say(3, [`남은 것을 위에서부터 하나씩 묻는다: ${left.join(" → ")}`, "다 물었으면 3-8의 여덟 줄을 보여 주고 확인받는다. 「네」를 받으면 「만들기 확인: 네」로 적는다"], "남은 것 가운데 첫 질문 하나");
}
say(4, ["references/structure.md, why.md, template.md를 읽고 prd.md를 쓴다", "info-map.mjs --prd와 compare.mjs를 돌려 고친다", "멈추지 말고 5단계로 넘어가 사이트를 만든다"], SHOWN);
