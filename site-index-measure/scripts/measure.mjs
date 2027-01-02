#!/usr/bin/env node
// 매일 측정: 오늘 물을 질문과 오늘 할 일 하나를 알려 주고, 물어본 결과와 고친 것을 적는다.
// 보기:     node measure.mjs
// 정하기:   node measure.mjs plan --q1 "알아보는 말" --q2 "사례를 찾는 말" --q3 "맡길 곳을 찾는 말" [--stages 1,2,3] [--focus 3]
//           node measure.mjs plan [prd.md]                    (prd.md의 손님 질문을 그대로 가져온다)
// 후보:     node measure.mjs more --stage 1 "질문" "질문"      (뽑았지만 아직 재지 않는 질문을 적어 둔다)
// 더하기:   node measure.mjs take 2                            (후보 2번을 재는 질문으로 옮긴다. 처음 질문은 그대로)
// 적기:     node measure.mjs add --q 1 --where "구글 AI 답" --found yes|no|none [--note "본 것"]   (none = AI 답이 안 떴음)
// 고침:     node measure.mjs changed --q 1 --what "무엇을 고쳤나"   (인터넷에 올린 날에 적는다. 일주일에 하나)
// 색인:     node measure.mjs indexed --google 1 --naver 0
// 매일로:   node measure.mjs daily                             (일주일에 한 번 재던 예전 기록을 매일로 바꾼다. 질문과 기록은 그대로)
// 이름표:   node measure.mjs layers 2,3,3 [--focus 3]          (예전 기록의 질문이 얼마나 넓은지만 붙인다)
import fs from "node:fs";
import path from "node:path";
import { parseArgs, readJson, writeJson, LAYER, MEASURE, STAGE, betweenDays as between, fairChance, sinceChange } from "./lib.mjs";

const args = parseArgs(process.argv.slice(2));
const file = path.join(path.resolve(args.out || "seo-check"), "measure.json");
const data = readJson(file, null) || { questions: [], runs: [] };
data.runs ||= [];
data.pool ||= [];
data.changes ||= [];
data.due = [data.due].flat().filter(Boolean);
const [cmd, ...rest] = args._;
const stop = (msg) => {
  console.error(msg);
  process.exit(1);
};
const two = (n) => String(n).padStart(2, "0");
const day = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const today = args.date || day(new Date());
if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) stop("날짜는 2027-01-08처럼 적어 주세요.");
const text = (v) => (typeof v === "string" ? v.trim() : "");
const same = (a, b) => a.replace(/[\s?？.]/g, "") === b.replace(/[\s?？.]/g, "");

// 오늘 기록을 찾거나 만든다. 예전 기록은 고치지 않는다
function run() {
  let r = data.runs.find((x) => x.date === today);
  if (!r) {
    const n = between(data.start || data.runs[0]?.date || today, today);
    const label = n <= 0 ? "시작" : data.every === "day" ? `${n + 1}일째` : Math.round(n / 7) ? `${Math.round(n / 7)}주` : "시작";
    r = { date: today, label, answers: [] };
    data.runs.push(r);
    data.runs.sort((a, b) => a.date.localeCompare(b.date));
  }
  r.answers ||= [];
  return r;
}
function question() {
  const q = Number(args.q);
  if (!data.questions.length) stop("먼저 measure.mjs plan 으로 질문 3개를 정해 주세요.");
  if (!(Number.isInteger(q) && q >= 1 && q <= data.questions.length)) stop(`--q 는 1에서 ${data.questions.length} 사이예요.`);
  return q;
}
// 먼저 챙길 질문을 적는다
function focus() {
  if (args.focus === undefined) return;
  if (![1, 2, 3].includes(Number(args.focus))) stop("--focus 에는 먼저 챙길 질문을 1, 2, 3 가운데 하나로 적어 주세요.");
  data.focus = Number(args.focus);
}
// 마크다운 표에서 줄을 읽는다
function table(src, title) {
  if (!fs.existsSync(src)) return [];
  const lines = fs.readFileSync(src, "utf8").replace(/\r\n/g, "\n").split("\n");
  const at = lines.findIndex((l) => l.startsWith("## ") && l.includes(title));
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return at < 0 ? [] : lines.slice(at, end < 0 ? undefined : end).filter((l) => l.trim().startsWith("|")).slice(2)
    .map((l) => l.trim().replace(/^\|/, "").split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, "|").replace(/\*\*|`/g, "").trim()));
}
// 「교육할 사람을 찾는 중」처럼 사업에 맞춰 바꿔 적은 이름도 셋째 단계로 읽는다
const stageOf = (s = "") => (s.includes("알아") ? 1 : /사례|후기/.test(s) ? 2 : /찾는|고르는|정하/.test(s) ? 3 : 0);
function addPool(q, stage, from) {
  if (!q || data.questions.some((x) => same(x, q)) || data.pool.some((p) => same(p.text, q))) return false;
  data.pool.push({ text: q, ...(stage ? { stage } : {}), ...(from ? { from } : {}) });
  return true;
}

if (cmd === "plan") {
  const src = rest[0] || "prd.md";
  const made = table(path.join(path.dirname(src), "sources.md"), "질문 후보").map((r) => ({ stage: stageOf(r[0]), text: r[1], from: r[2] })).filter((r) => r.text);
  const given = [1, 2, 3].map((n) => args[`q${n}`]);
  if (!data.questions.length) {
    if (given.some((q) => q !== undefined)) {
      if (!given.every((q) => text(q))) stop("--q1, --q2, --q3 세 개를 모두 적어 주세요.");
      if (new Set(given.map((q) => text(q))).size !== 3) stop("같은 질문이 두 번 있어요. 세 개가 서로 달라야 비교할 수 있어요.");
      data.questions = given.map((q) => text(q));
      data.stages = [1, 2, 3];
    } else {
      if (!fs.existsSync(src)) stop(`${src} 이 없어요. 손님 질문 3개를 함께 정한 뒤 --q1, --q2, --q3으로 적어 주세요.`);
      data.questions = table(src, "손님 질문").map((r) => r[1]).filter(Boolean);
      if (!data.questions.length) stop(`${src}에서 손님 질문을 찾지 못했어요.`);
      const found = data.questions.map((q) => made.find((m) => same(m.text, q))?.stage || 0);
      if (found.every(Boolean)) data.stages = found;
    }
    if (args.stages !== undefined) {
      const list = String(args.stages).split(",").map(Number);
      if (list.length !== data.questions.length || !list.every((n) => STAGE[n])) stop(`--stages 에는 질문 ${data.questions.length}개의 단계를 순서대로 적어 주세요. 1 ${STAGE[1]}, 2 ${STAGE[2]}, 3 ${STAGE[3]}. 예: --stages 1,2,3`);
      data.stages = list;
    }
    data.every = "day";
    // 맡길 곳을 찾는 질문이 문의에 가장 가깝다고 보고 먼저 챙긴다(셀피쉬클럽의 가설)
    if (data.stages?.includes(3)) data.focus = 3;
    focus();
  } else console.log("질문은 처음 정한 그대로 둬요. 바꾸면 비교가 안 돼요.");
  for (const m of made) addPool(m.text, m.stage, m.from);
  data.start ||= today;
  writeJson(file, data);
} else if (cmd === "more") {
  const stage = args.stage === undefined ? 0 : Number(args.stage);
  if (args.stage !== undefined && !STAGE[stage]) stop(`--stage 는 1 ${STAGE[1]}, 2 ${STAGE[2]}, 3 ${STAGE[3]} 가운데 하나예요.`);
  if (!rest.length) stop('예: node measure.mjs more --stage 1 "뷰티 디자인 AI 교육 추천해 줘"');
  const n = rest.filter((q) => addPool(q.trim(), stage, text(args.from))).length;
  console.log(`후보 ${n}개를 적었어요.${n < rest.length ? " 이미 있는 질문은 뺐어요." : ""}`);
  writeJson(file, data);
} else if (cmd === "take") {
  const p = data.pool[Number(rest[0]) - 1];
  if (!p) stop(data.pool.length ? `후보 번호를 1에서 ${data.pool.length} 사이로 적어 주세요.` : "적어 둔 후보가 없어요. more로 먼저 적어 주세요.");
  if (data.questions.length >= MEASURE.most) stop(`매일 재는 질문은 ${MEASURE.most}개까지예요. 너무 많으면 구글이 사람인지 확인하고, 매일 이어 가기도 어려워요.`);
  data.questions.push(p.text);
  if (data.stages || p.stage) data.stages = data.questions.map((_, i) => (i === data.questions.length - 1 ? p.stage || 0 : data.stages?.[i] || 0));
  data.pool.splice(Number(rest[0]) - 1, 1);
  console.log(`「${p.text}」를 ${data.questions.length}번 질문으로 더했어요. 처음 질문은 그대로 이어서 재요.`);
  writeJson(file, data);
} else if (cmd === "daily") {
  if (!data.questions.length) stop("아직 정한 질문이 없어요. 먼저 plan으로 정해 주세요.");
  data.every = "day";
  data.due = [];
  writeJson(file, data);
  console.log("오늘부터 매일 재요. 질문과 지금까지 적은 기록은 그대로예요.");
} else if (cmd === "layers") {
  if (!data.questions.length) stop("아직 정한 질문이 없어요. 먼저 plan으로 정해 주세요.");
  const list = String(rest[0] || "").split(",").map((s) => Number(s.trim()));
  if (list.length !== data.questions.length || !list.every((n) => LAYER[n])) stop(`질문 ${data.questions.length}개의 넓이를 순서대로 적어 주세요. 1 아주 넓은 말, 2 조금 더 넓은 말, 3 사정이 자세한 말. 예: layers 2,3,3`);
  data.layers = list;
  focus();
  writeJson(file, data);
} else if (cmd === "add") {
  const q = question();
  if (!text(args.where)) stop("--where 에 물어본 곳을 적어 주세요. 예: --where ChatGPT");
  if (!["yes", "no", "none"].includes(args.found)) stop("--found 는 yes, no, none(AI 답이 안 떴음) 가운데 하나로 적어 주세요. 직접 본 것만 적어요.");
  const r = run();
  r.answers = r.answers.filter((a) => !(Number(a.q) === q && a.where === args.where));
  r.answers.push({ q, where: args.where, found: args.found === "none" ? null : args.found === "yes", note: text(args.note) });
  writeJson(file, data);
} else if (cmd === "changed") {
  const q = question();
  if (!text(args.what)) stop('--what 에 무엇을 고쳤는지 적어 주세요. 예: --what "교육 사례 페이지를 새로 만듦"');
  const last = data.changes.at(-1);
  if (last && between(last.date, today) < MEASURE.gap && !args.anyway) stop(`${last.date}에 이미 하나 고쳤어요(${last.what}). 일주일에 하나만 고쳐야 무엇 때문에 달라졌는지 볼 수 있어요. 틀린 가격처럼 꼭 고쳐야 하는 것이면 --anyway 를 붙여요.`);
  data.changes.push({ date: today, q, what: text(args.what) });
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
} else if (cmd) stop("쓸 수 있는 것: plan · more · take · add · changed · indexed · daily · layers");

// ── 보여 주기 ──
if (!data.questions.length) {
  console.log("아직 정한 질문이 없어요. 「질문 뭘로 정해」라고 하면 손님 단계마다 여러 개를 뽑아 드려요.");
  process.exit(0);
}
const nameOf = (i) => STAGE[data.stages?.[i]] || LAYER[data.layers?.[i]] || "";
console.log(`\n재는 질문\n${data.questions.map((q, i) => `${i + 1}. ${q}${nameOf(i) ? `  [${nameOf(i)}]` : ""}`).join("\n")}`);
if (data.pool.length) console.log(`\n다음에 더할 후보\n${data.pool.map((p, i) => `${i + 1}. ${p.text}${STAGE[p.stage] ? `  [${STAGE[p.stage]}]` : ""}`).join("\n")}`);

const withIndex = data.runs.filter((r) => r.indexed);
if (withIndex.length) {
  const now = withIndex.at(-1), was = withIndex.at(-2);
  console.log(`\n색인 (${now.date})`);
  for (const [k, n] of [["google", "구글"], ["naver", "네이버"]]) if (now.indexed[k] !== undefined) {
    const old = was?.indexed?.[k];
    console.log(`  ${n} ${now.indexed[k]}쪽${old === undefined ? "" : old === now.indexed[k] ? " (지난번과 같음)" : ` (지난번 ${old}쪽)`}`);
  }
}

const places = [...new Set(data.runs.flatMap((r) => (r.answers || []).map((a) => a.where)))];
const rows = data.questions.flatMap((_, i) => places.map((where) => ({ i, where, ...sinceChange(data, i + 1, where) })).filter((x) => x.all.n));
if (rows.length) {
  console.log("\n지금까지");
  for (const x of rows) {
    const line = x.change
      ? `고치기 전 ${x.before.n}번 중 ${x.before.yes}번 → 고친 뒤 ${x.after.n}번 중 ${x.after.yes}번`
      : `${x.all.n}번 물어 ${x.all.yes}번 나왔어요`;
    console.log(`  질문 ${x.i + 1} · ${x.where}: ${line}`);
  }
}
if (data.changes.length) console.log(`\n고친 것\n${data.changes.map((c) => `  ${c.date} · 질문 ${c.q} · ${c.what}`).join("\n")}`);

// 일주일에 한 번 재던 예전 기록
if (data.every !== "day") {
  const next = data.due.find((d) => !data.runs.some((r) => Math.abs(between(d, r.date)) <= 3 && r.date !== data.start));
  console.log(next ? `\n다음에 잴 날: ${next}` : "\n정해 둔 날을 다 쟀어요.");
  console.log("지금은 매일 재는 것을 권해요. 질문과 기록은 그대로 두고 바꾸려면: node measure.mjs daily");
  process.exit(0);
}

// ── 오늘 할 일 하나 ──
// 까닭은 말하지 않는다. 숫자(7번, 14번, 일주일)는 셀피쉬클럽이 정한 것이고 공식 기준이 아니다
const asked = new Set((data.runs.find((r) => r.date === today)?.answers || []).map((a) => Number(a.q)));
const left = data.questions.map((_, i) => i + 1).filter((q) => !asked.has(q));
const lastChange = data.changes.at(-1);
const resting = lastChange && between(lastChange.date, today) < MEASURE.gap;
const first = [...(data.stages || data.layers || [])].indexOf(data.focus);
const order = [...rows].sort((a, b) => (b.i === first) - (a.i === first) || a.i - b.i);
const main = [...new Map(order.map((x) => [x.i, order.filter((y) => y.i === x.i).sort((a, b) => b.all.n - a.all.n)[0]])).values()];
const judge = main.find((x) => x.change && x.after.n >= MEASURE.after);
const low = main.find((x) => (x.change ? x.after.n >= MEASURE.after : x.all.n >= MEASURE.before) && x.recent.yes / x.recent.n < MEASURE.often);
const settled = main.length === data.questions.length && main.every((x) => x.recent.n >= MEASURE.after && x.recent.yes / x.recent.n >= MEASURE.often);

console.log(`\n오늘 (${today})`);
console.log(left.length ? `  물어볼 질문: ${left.join(", ")}번. 하루에 한 번이면 돼요.` : "  오늘 물을 질문은 다 물었어요.");
let back = false;
if (judge) {
  const p = fairChance(judge.before.yes, judge.before.n, judge.after.yes, judge.after.n);
  const up = judge.after.yes / judge.after.n > (judge.before.n ? judge.before.yes / judge.before.n : 0);
  back = judge.before.n > 0 && p < 0.05 && !up;
  const word = !judge.before.n ? "고치기 전 기록이 없어서 견줄 수는 없어요" : p >= 0.05 ? "아직 우연일 수도 있는 차이예요" : up ? "전보다 더 자주 나와요. 우연으로 보기는 어려워요" : "전보다 덜 나와요";
  console.log(`  견줘 보기: 질문 ${judge.i + 1}은 고친 뒤 ${judge.after.n}번이 모였어요. ${word}.`);
}
if (back) console.log(`  할 일: 질문 ${judge.i + 1}에서 바꾼 것을 되돌릴지 먼저 봐요. 다른 질문도 같이 줄었으면 AI가 바뀐 것일 수 있어요.`);
else if (resting) console.log(`  할 일: 묻기만 해요. ${lastChange.date}에 하나 고쳤으니 다음에 고치는 날은 ${MEASURE.gap - between(lastChange.date, today)}일 뒤예요.`);
else if (low) console.log(`  할 일: 질문 ${low.i + 1}에서 하나를 고쳐요. 최근 ${low.recent.n}번 중 ${low.recent.yes}번 나왔어요. 답할 페이지가 있는지 보고 바꿀 것 하나를 제안해요.${low.change ? " 지난번에 한 것과 다른 까닭을 찾아요." : ""}`);
else if (settled) console.log(`  할 일: 질문을 하나 더해요. 지금 질문은 자리를 잡았어요.${data.pool.length ? " 후보에서 하나 골라요." : ""}`);
else console.log(`  할 일: 묻기만 해요. 까닭을 찾는 것은 ${MEASURE.before}번, 고친 뒤 견주는 것은 ${MEASURE.after}번이 모이면 해요. 답할 페이지가 아예 없으면 기다리지 않고 제안해도 돼요.`);
