#!/usr/bin/env node
// 진행 지도: 지금 어디까지 했는지 보여 주고, 끝난 단계를 적는다.
// 보기: node progress.mjs            적기: node progress.mjs <단계> <done|doing|skip|later|fail|todo> ["메모"]
import path from "node:path";
import { parseArgs, readJson, writeJson, STEPS, STATUS } from "./lib.mjs";

const args = parseArgs(process.argv.slice(2));
const file = path.join(path.resolve(args.out || "seo-check"), "register.json");
const data = readJson(file, { steps: [] });
if (!Array.isArray(data.steps)) data.steps = [];
const [id, status, note] = args._;

if (id) {
  if (!STEPS.some((s) => s.id === id) || !STATUS[status]) {
    console.error(`이렇게 적어 주세요: node progress.mjs <단계> <${Object.keys(STATUS).join("|")}> "메모"\n단계: ${STEPS.map((s) => s.id).join(" · ")}`);
    process.exit(1);
  }
  const d = new Date();
  const two = (n) => String(n).padStart(2, "0");
  const at = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
  const old = data.steps.find((s) => s.id === id);
  const next = { id, status, at, note: note ?? old?.note ?? "" };
  if (old) Object.assign(old, next);
  else data.steps.push(next);
  writeJson(file, data);
}

const saved = Object.fromEntries(data.steps.map((s) => [s.id, s]));
const list = STEPS.map((s) => ({ ...s, status: saved[s.id]?.status || "todo", note: saved[s.id]?.note || "" }));
const main = list.filter((s) => !s.extra);
const finished = (s) => ["done", "skip", "later"].includes(s.status);
const here = main.find((s) => !finished(s));
const icon = { done: "✓", doing: "…", skip: "–", later: "↻", fail: "✕", todo: "·" };

console.log("\n① 발견 → ② 읽기 → ③ 색인 → ④ 노출   (오늘은 ①과 ②를 도와요)");
let group = "";
for (const s of list) {
  if (s.group !== group) console.log(`\n■ ${(group = s.group)}`);
  console.log(`  ${icon[s.status]} [${s.where}] ${s.name} · ${s.who}${s.note ? ` (${s.note})` : ""}${s === here ? "   ← 지금 여기" : ""}`);
}
console.log(`\n${main.filter(finished).length}/${main.length} 끝${here ? ` · 다음: [${here.where}] ${here.name} (${here.id})` : " · 오늘 할 일은 다 했어요. 이제 기다렸다가 다시 재요."}`);
