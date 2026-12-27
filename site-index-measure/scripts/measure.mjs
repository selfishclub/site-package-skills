#!/usr/bin/env node
// 매주 측정: 잴 날을 정하고, 물어본 결과를 적고, 지난번과 달라진 것을 보여 준다.
// 보기:   node measure.mjs
// 정하기: node measure.mjs plan [prd.md] [--weeks 4]        (질문 3개를 가져오고 7일마다 잴 날을 적는다)
// 적기:   node measure.mjs add --q 1 --where ChatGPT --found yes|no [--note "본 것"]
// 색인:   node measure.mjs indexed --google 1 --naver 0
import fs from "node:fs";
import path from "node:path";
import { parseArgs, readJson, writeJson } from "./lib.mjs";

const args = parseArgs(process.argv.slice(2));
const file = path.join(path.resolve(args.out || "seo-check"), "measure.json");
const data = readJson(file, null) || { questions: [], due: [], runs: [] };
data.runs ||= [];
data.due = [data.due].flat().filter(Boolean);
const [cmd, prd] = args._;
const stop = (msg) => {
  console.error(msg);
  process.exit(1);
};
const two = (n) => String(n).padStart(2, "0");
const day = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const plus = (s, n) => {
  const [y, m, d] = s.split("-").map(Number);
  return day(new Date(y, m - 1, d + n));
};
const between = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);
const today = args.date || day(new Date());
if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) stop("날짜는 2026-12-28처럼 적어 주세요.");

// 오늘 기록을 찾거나 만든다. 예전 기록은 고치지 않는다
function run() {
  let r = data.runs.find((x) => x.date === today);
  if (!r) {
    const from = data.start || data.runs[0]?.date || today;
    const week = Math.round(between(from, today) / 7);
    r = { date: today, label: week <= 0 ? "시작" : `${week}주`, answers: [] };
    data.runs.push(r);
    data.runs.sort((a, b) => a.date.localeCompare(b.date));
  }
  r.answers ||= [];
  return r;
}

if (cmd === "plan") {
  const src = prd || "prd.md";
  if (!data.questions.length) {
    if (!fs.existsSync(src)) stop(`${src} 이 없어요. 손님 질문 3개를 함께 정한 뒤 measure.json의 questions에 적어 주세요.`);
    const lines = fs.readFileSync(src, "utf8").replace(/\r\n/g, "\n").split("\n");
    const at = lines.findIndex((l) => l.startsWith("## ") && l.includes("손님 질문"));
    const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
    data.questions = at < 0 ? [] : lines.slice(at, end < 0 ? undefined : end).filter((l) => l.trim().startsWith("|")).slice(2)
      .map((l) => l.trim().replace(/^\|/, "").split(/(?<!\\)\|/)[1]?.replace(/\\\|/g, "|").replace(/\*\*|`/g, "").trim()).filter(Boolean);
    if (!data.questions.length) stop(`${src}에서 손님 질문을 찾지 못했어요.`);
  } else console.log("질문은 처음 정한 그대로 둬요. 바꾸면 비교가 안 돼요.");
  const weeks = Number(args.weeks || 4);
  if (!(weeks >= 1 && weeks <= 26)) stop("--weeks는 1에서 26 사이로 적어 주세요.");
  data.start ||= today;
  data.due = Array.from({ length: weeks }, (_, i) => plus(today, (i + 1) * 7));
  writeJson(file, data);
} else if (cmd === "add") {
  const q = Number(args.q);
  if (!data.questions.length) stop("먼저 node measure.mjs plan prd.md 로 질문을 정해 주세요.");
  if (!(q >= 1 && q <= data.questions.length)) stop(`--q 는 1에서 ${data.questions.length} 사이예요.`);
  if (!args.where || args.where === true) stop("--where 에 물어본 곳을 적어 주세요. 예: --where ChatGPT");
  if (!["yes", "no"].includes(args.found)) stop("--found 는 yes 나 no 로 적어 주세요. 직접 본 것만 적어요.");
  const r = run();
  r.answers = r.answers.filter((a) => !(Number(a.q) === q && a.where === args.where));
  r.answers.push({ q, where: args.where, found: args.found === "yes", note: typeof args.note === "string" ? args.note : "" });
  writeJson(file, data);
} else if (cmd === "indexed") {
  const r = run();
  r.indexed ||= {};
  let any = false;
  for (const k of ["google", "naver"]) if (args[k] !== undefined) {
    if (!/^\d+$/.test(String(args[k]))) stop(`--${k} 에는 색인된 페이지 수를 숫자로 적어 주세요.`);
    r.indexed[k] = Number(args[k]);
    any = true;
  }
  if (!any) stop("예: node measure.mjs indexed --google 1 --naver 0");
  writeJson(file, data);
} else if (cmd) stop("쓸 수 있는 것: plan · add · indexed");

// ── 보여 주기 ──
if (!data.questions.length) {
  console.log("아직 정한 질문이 없어요. node measure.mjs plan prd.md");
  process.exit(0);
}
console.log(`\n손님 질문\n${data.questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}`);
const last = data.runs.at(-1);
const prev = data.runs.at(-2);
if (last) {
  console.log(`\n${last.label} (${last.date})`);
  if (last.indexed) for (const [k, n] of [["google", "구글"], ["naver", "네이버"]]) if (last.indexed[k] !== undefined) {
    const was = prev?.indexed?.[k];
    console.log(`  ${n} 색인 ${last.indexed[k]}쪽${was === undefined ? "" : was === last.indexed[k] ? " (지난번과 같음)" : ` (지난번 ${was}쪽)`}`);
  }
  for (const a of [...last.answers || []].sort((x, y) => x.q - y.q)) {
    const was = prev?.answers?.find((x) => Number(x.q) === Number(a.q) && x.where === a.where);
    const change = !was ? "" : was.found === a.found ? " · 지난번과 같음" : a.found ? " · 지난번에는 안 나왔어요" : " · 지난번에는 나왔어요";
    console.log(`  질문 ${a.q} · ${a.where}: ${a.found ? "나왔어요" : "안 나왔어요"}${change}${a.note ? ` (${a.note})` : ""}`);
  }
}
// 잴 날에서 3일 안에 쟀으면 그 주는 한 것으로 본다
const next = data.due.find((d) => !data.runs.some((r) => Math.abs(between(d, r.date)) <= 3 && r.date !== data.start));
if (next) {
  const left = between(today, next);
  console.log(`\n다음에 잴 날: ${next} ${left > 0 ? `(${left}일 뒤)` : left === 0 ? "(오늘)" : `(${-left}일 지났어요. 오늘 재도 괜찮아요)`}`);
} else console.log("\n정해 둔 날을 다 쟀어요. 더 보려면 node measure.mjs plan --weeks 4");
