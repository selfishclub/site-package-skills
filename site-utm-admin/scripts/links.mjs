#!/usr/bin/env node
// 물어본 답으로 UTM 링크를 한 번에 만들고, 어드민의 「UTM 링크 만들기」에도 같은 값을 넣는다.
// 사용: node links.mjs --site https://내주소 --campaign open --to / \
//        --at "인스타 프로필=instagram/profile" --at "카톡방=kakao/openchat" --at "인스타 릴스=instagram/reel/reel-0103"
// 사이트 폴더에서 돌리면 utm-links.md를 쓰고, lib/inflow/channels.ts를 맞춘다. 끝에 --dry를 붙이면 보여 주기만 한다.
import fs from "node:fs";
import path from "node:path";

const stop = (msg) => { console.error(msg); process.exit(1); };
const dry = process.argv.includes("--dry");
const argv = process.argv.slice(2).filter((a) => a !== "--dry");
const opt = { at: [], to: "/", campaign: "open" };
for (let i = 0; i < argv.length; i += 2) {
  const name = argv[i].replace(/^--/, "");
  const value = argv[i + 1];
  if (!["site", "campaign", "to", "at"].includes(name) || value === undefined) stop(`읽지 못했어요: ${argv[i]}`);
  if (name === "at") opt.at.push(value); else opt[name] = value;
}
if (!opt.site) stop("--site 에 공개된 사이트 주소를 넣어 주세요.");
let base;
try { base = new URL(opt.site); } catch { stop("주소는 https://로 시작해야 해요."); }
if (!/^https?:$/.test(base.protocol)) stop("주소는 https://로 시작해야 해요.");
if (!opt.at.length) stop('--at 에 올릴 곳을 넣어 주세요. 예: --at "인스타 프로필=instagram/profile"');

const NAME = /^[a-z0-9][a-z0-9_-]*$/;
const check = (v, what) => { if (!NAME.test(v)) stop(`${what} 「${v}」은 쓸 수 없어요. 소문자 영어, 숫자, -, _ 만 써요.`); return v; };
check(opt.campaign, "캠페인 이름");
const target = new URL(opt.to, base);
if (target.origin !== base.origin) stop("--to 에는 내 사이트 안의 페이지를 넣어 주세요. 예: /");

const seen = new Set();
const list = opt.at.map((line) => {
  const cut = line.lastIndexOf("=");
  const label = line.slice(0, cut).trim();
  const [source, medium, content = ""] = line.slice(cut + 1).trim().split("/");
  if (cut < 1 || !source || !medium) stop(`「${line}」을 「이름=어디/자리」 모양으로 적어 주세요.`);
  check(source, "어디(source)"); check(medium, "자리(medium)");
  if (content) check(content, "구분 이름(content)");
  if (/chatgpt|openai|perplexity|gemini|claude/.test(source)) stop(`${source}는 AI가 스스로 붙이는 이름이에요. 내 링크에 쓰면 진짜 AI 방문과 섞여요.`);
  const key = [source, medium, content].join("/");
  if (seen.has(key)) stop(`${key}가 두 번 들어갔어요. 올릴 곳마다 이름이 달라야 나눠 볼 수 있어요.`);
  seen.add(key);
  const url = new URL(target.pathname, base);
  for (const [k, v] of [["source", source], ["medium", medium], ["campaign", opt.campaign], ["content", content]]) if (v) url.searchParams.set(`utm_${k}`, v);
  return { label, source, medium, content, href: url.toString() };
});

const cell = (v) => v.replace(/\|/g, "\\|");
const md = `# 내 UTM 링크

- 무슨 일로 알리나: ${opt.campaign}
- 누르면 열리는 곳: ${target.pathname}

| 올릴 곳 | 링크 | 올렸나 | 눌러 봤나 |
|---|---|---|---|
${list.map((l) => `| ${cell(l.label)}${l.content ? ` (${l.content})` : ""} | ${l.href} | [ ] | [ ] |`).join("\n")}

올릴 곳마다 자기 링크만 써요. 프로필 링크를 카톡방에 그대로 올리면 나눠 볼 수 없어요.
`;
if (dry) { console.log(`${md}\n미리 보기예요. 저장하지 않았어요.`); process.exit(0); }
fs.writeFileSync("utm-links.md", md);
console.log(`${md}\n저장: ${path.resolve("utm-links.md")}`);

// 어드민의 링크 만들기에도 같은 순서와 이름을 넣는다
const file = ["lib/inflow/channels.ts", "src/lib/inflow/channels.ts"].find((f) => fs.existsSync(f));
if (!file) console.log("어드민 파일이 아직 없어요. install.mjs로 넣은 뒤 이 명령을 한 번 더 돌리면 어드민에도 들어가요.");
else {
  let code = fs.readFileSync(file, "utf8");
  const have = [...code.matchAll(/\{ label: ("(?:[^"\\]|\\.)*"), source: "([^"]*)", medium: "([^"]*)" \}/g)].map((m) => ({ label: JSON.parse(m[1]), source: m[2], medium: m[3] }));
  const mine = list.filter((l, i) => list.findIndex((x) => x.source === l.source && x.medium === l.medium) === i);
  const rest = have.filter((h) => !mine.some((m) => m.source === h.source && m.medium === h.medium));
  const lines = [...mine, ...rest].map((c) => `  { label: ${JSON.stringify(c.label)}, source: "${c.source}", medium: "${c.medium}" },`).join("\n");
  const list2 = /(export const CHANNELS: Channel\[\] = \[\n)[\s\S]*?(\n\];)/;
  const plan = /export const PLAN = \{[^\n]*\};/;
  if (!list2.test(code) || !plan.test(code)) stop(`${file}의 모양이 달라서 고치지 않았어요. 올릴 곳을 손으로 맨 위에 넣어 주세요.`);
  code = code.replace(list2, (_, a, b) => a + lines + b).replace(plan, () => `export const PLAN = { path: ${JSON.stringify(target.pathname)}, campaign: "${opt.campaign}", picked: ${mine.length} };`);
  fs.writeFileSync(file, code);
  console.log(`어드민에도 넣었어요: ${file}`);
}
