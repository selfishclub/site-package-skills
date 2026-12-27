#!/usr/bin/env node
// PRD 대조: prd.md에서 정한 문구가 공개된 첫 화면의 HTML에 그대로 있는지 본다.
// 사용: node match.mjs <공개 주소> [prd.md] [--out seo-check]
import fs from "node:fs";
import path from "node:path";
import { parseArgs, normalizeUrl, fetchPage, title, metaContent, headings, visibleText, writeJson, MARK } from "./lib.mjs";

const args = parseArgs(process.argv.slice(2));
const url = normalizeUrl(args._[0]);
const src = args._[1] || "prd.md";
if (!url) {
  console.error("주소를 넣어 주세요. 예: node match.mjs https://내주소 prd.md");
  process.exit(1);
}
if (!fs.existsSync(src)) {
  console.error(`${src} 이 없어요. PRD 없이 만든 사이트라면 이 단계는 건너뛰어요.`);
  process.exit(1);
}
const md = fs.readFileSync(src, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const clean = (s = "") => s.replace(/\\\|/g, "|").replace(/\*\*|`/g, "").trim();
const flat = (s = "") => clean(s).replace(/[\s?？.。!,·'"“”‘’「」]/g, "").toLowerCase();

function section(name) {
  const lines = md.split("\n");
  const at = lines.findIndex((l) => l.startsWith("## ") && l.includes(name));
  if (at < 0) return "";
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at + 1, end < 0 ? undefined : end).join("\n");
}
const pick = (re) => clean((md.match(re) || [])[1]);
const want = {
  title: pick(/검색 제목\(title\):\s*(.+)/),
  desc: pick(/검색 설명\(description\):\s*(.+)/),
  h1: section("한 줄 소개").split("\n").map(clean).find((l) => l && !l.startsWith("-")) || "",
  qa: section("손님 질문").split("\n").filter((l) => l.trim().startsWith("|")).slice(2)
    .map((l) => l.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).map(clean)),
};
if (!want.title && !want.qa.length) {
  console.error("이 파일에서 검색 제목과 손님 질문을 찾지 못했어요. site-prd로 쓴 prd.md인지 봐 주세요.");
  process.exit(1);
}

const page = await fetchPage(url);
if (!page.ok || page.status !== 200) {
  console.error(`첫 화면을 받지 못했어요: ${page.error || page.status}`);
  if (/fetch failed|ENOTFOUND|EPERM/.test(page.error || "")) console.error("코덱스라면 연결이 막혔을 수 있어요. 승인을 받아 다시 실행해 주세요.");
  process.exit(1);
}
const html = page.body;
const body = visibleText(html);
const h1 = headings(html, 1);
const h2 = headings(html, 2);
const same = (a, b) => flat(a) !== "" && flat(a) === flat(b);

const items = [];
const add = (name, prd, site, ok, soft) => prd && !prd.startsWith("✎") && items.push({ name, prd, site, grade: ok ? "pass" : soft ? "warn" : "fail" });
const t = title(html) || "";
const d = metaContent(html, "description") || "";
add("검색 제목", want.title, t, same(want.title, t));
add("검색 설명", want.desc, d, same(want.desc, d));
add("첫 화면 큰 제목", want.h1, h1.join(" / "), h1.length === 1 && same(want.h1, h1[0]), true);
want.qa.forEach(([, q, a], i) => {
  const hit = h2.find((h) => same(h, q));
  add(`손님 질문 ${i + 1}`, q, hit || (flat(body).includes(flat(q)) ? "글에는 있지만 글 제목(H2)이 아니에요" : ""), !!hit);
  const answered = !!a && flat(body).includes(flat(a));
  add(`질문 ${i + 1}의 답`, a, answered ? "있어요" : "", answered);
});

const file = path.join(path.resolve(args.out || "seo-check"), "match.json");
writeJson(file, { url: page.url, prd: src, checkedAt: new Date().toISOString(), items });
console.log(`PRD대로 나갔나요 · ${page.url}\n`);
for (const m of items) {
  console.log(`${MARK[m.grade]} ${m.name}`);
  if (m.grade !== "pass") console.log(`    PRD:    ${m.prd}\n    사이트: ${m.site || "없음"}`);
}
const bad = items.filter((m) => m.grade !== "pass").length;
console.log(`\n${bad ? `다른 곳 ${bad}개` : "PRD에서 정한 문구가 모두 그대로 있어요"} · 저장: ${file}`);
