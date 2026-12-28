#!/usr/bin/env node
// 매주 측정: 어사이드가 로그인하지 않은 창에서 질문 3개를 구글에 묻고, AI 답에 내 이름이나 주소가 있는지 본다.
// 쓰기: node ask.mjs https://내주소 --name "내 이름,가게 이름" [--q 1] [--show] [--out seo-check]
// 기록은 하지 않는다. 결과를 사람에게 보여 주고 확인받은 뒤 measure.mjs add로 적는다.
import path from "node:path";
import { spawn } from "node:child_process";
import { normalizeUrl, parseArgs, readJson } from "./lib.mjs";

const args = parseArgs(process.argv.slice(2));
const stop = (msg) => {
  console.error(msg);
  process.exit(1);
};
const HAND = "남은 질문은 시크릿 창에서 직접 물어보고, 본 대로 알려 주세요.";
const url = normalizeUrl(args._[0]);
const names = String(typeof args.name === "string" ? args.name : "").split(",").map((s) => s.trim()).filter((s) => s.length > 1);
if (!url || !names.length) stop('이렇게 써요: node ask.mjs https://내주소 --name "내 이름,가게 이름"');
const questions = readJson(path.join(path.resolve(args.out || "seo-check"), "measure.json"), null)?.questions || [];
if (!questions.length) stop("먼저 node measure.mjs plan prd.md 로 질문을 정해 주세요.");
const only = args.q === undefined ? 0 : Number(args.q);
if (args.q !== undefined && !(only >= 1 && only <= questions.length)) stop(`--q 는 1에서 ${questions.length} 사이예요.`);

const host = new URL(url).hostname.replace(/^www\./, "");
const PROFILE = "site-measure"; // 측정에만 쓰는, 로그인하지 않은 어사이드 프로필

// 구글 화면 안에서 도는 함수. 글자를 그대로 넘기므로 바깥 변수를 쓰지 않는다
function readAnswer({ names, host }) {
  if (location.pathname.startsWith("/sorry")) return { state: "blocked" };
  const leaf = (w) => [...document.querySelectorAll("h1,h2,strong,span,div")].find((e) => !e.children.length && e.textContent.trim() === w);
  const head = leaf("AI 개요");
  if (!head) return { state: "none" };
  const web = leaf("웹 검색결과");
  let box = head;
  while (box.parentElement && box.parentElement !== document.body && !["rso", "search", "center_col"].includes(box.parentElement.id) && !(web && box.parentElement.contains(web))) box = box.parentElement;
  const more = box.querySelector('[aria-label="AI 개요 더보기"][aria-expanded="false"]');
  if (more && more.getBoundingClientRect().width) more.click();
  const text = box.innerText.replace(/\s+/g, " ");
  if (/AI 개요를 (사용할|생성할|표시할) 수 없/.test(text)) return { state: "none" };
  const low = text.toLowerCase();
  const at = names.map((n) => low.indexOf(n.toLowerCase())).filter((i) => i >= 0).sort((a, b) => a - b)[0];
  const link = low.includes(host) || [...box.querySelectorAll("a[href]")].some((a) => { try { const h = new URL(a.href).hostname; return h === host || h === `www.${host}`; } catch { return false; } });
  // 찾은 이름에 형광펜을 칠한다
  if (typeof Highlight === "function") {
    const ranges = [], w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) for (const n of [...names, host]) {
      const i = w.currentNode.data.toLowerCase().indexOf(n.toLowerCase());
      if (i < 0 || !w.currentNode.parentElement?.getClientRects().length) continue;
      const r = new Range();
      r.setStart(w.currentNode, i);
      r.setEnd(w.currentNode, i + n.length);
      ranges.push(r);
    }
    if (ranges.length) {
      CSS.highlights.set("mine", new Highlight(...ranges));
      if (!document.getElementById("mine-css")) {
        const s = document.createElement("style");
        s.id = "mine-css";
        s.textContent = "::highlight(mine){background:#ff0;color:#000}";
        document.head.append(s);
      }
    }
  }
  return { state: "ok", len: text.length, name: at !== undefined, link, near: at === undefined ? "" : text.slice(Math.max(0, at - 50), at + 90) };
}

const code = (q) => `
const P=${JSON.stringify(PROFILE)};
if(!(await subProfiles.list()).some(x=>x.name===P)) await subProfiles.create(P);
const t=await openTab(${JSON.stringify("https://www.google.com/search?hl=ko&q=" + encodeURIComponent(q))},{subProfile:P,waitUntil:'domcontentloaded'});
${args.show ? "await Promise.resolve(focusTab(t)).catch(()=>{});" : ""}
let r={state:'none'},last=-1;
for(let i=0;i<14;i++){ await sleep(1200); r=await t.evaluate(${readAnswer.toString()},${JSON.stringify({ names, host })}).catch(()=>({state:'none'})); if(r.state==='blocked') break; if(r.state==='ok'&&r.len>250&&r.len===last) break; last=r.len??-1; }
console.log('@@'+JSON.stringify(r)+'@@');
${args.show ? "await sleep(4000);" : ""}
await closeTab(t);`;

function aside(js) {
  return new Promise((ok) => {
    const p = spawn("aside", ["repl", js]);
    let out = "";
    const timer = setTimeout(() => p.kill(), 60000);
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    p.on("error", (e) => { clearTimeout(timer); ok({ state: e.code === "ENOENT" ? "missing" : "error", out: e.message }); });
    p.on("close", () => {
      clearTimeout(timer);
      const m = out.match(/@@(\{.*?\})@@/s);
      ok(m ? JSON.parse(m[1]) : { state: "error", out });
    });
  });
}

console.log("로그인하지 않은 창에서 구글에 물어봐요.\n");
for (const [i, q] of questions.entries()) {
  if (only && only !== i + 1) continue;
  const r = await aside(code(q));
  if (r.state === "missing") stop(`어사이드 명령(aside)을 찾지 못했어요. ${HAND}`);
  if (r.state === "blocked") stop(`구글이 사람인지 확인하고 있어요. 짧은 시간에 여러 번 물으면 그래요. 보안 확인은 사람만 할 수 있어서 여기서 멈춰요. 바로 다시 돌리지 않아요. ${HAND}`);
  if (r.state === "error") {
    if (/EPERM|ECONNREFUSED|not permitted/i.test(r.out)) stop("어사이드에 연결하지 못했어요. 어사이드가 켜져 있는지 보고, 코덱스라면 같은 명령을 승인받아 다시 실행해 주세요.");
    stop(`어사이드가 답하지 않았어요. ${HAND}\n${String(r.out).trim().slice(-300)}`);
  }
  console.log(`질문 ${i + 1}. ${q}`);
  if (r.state === "none") console.log("  이번에는 구글 AI 답이 안 떴어요. 「안 나왔어요」로 적지 않아요.\n");
  else {
    console.log(`  내 이름: ${r.name ? "있어요" : "없어요"} · 내 사이트: ${r.link ? "있어요" : "없어요"}`);
    if (r.near) console.log(`  본 글: …${r.near}…`);
    console.log(`  적을 때: measure.mjs add --q ${i + 1} --where "구글 AI 답" --found ${r.name || r.link ? "yes" : "no"}\n`);
  }
}
console.log("사람에게 보여 주고 확인받은 뒤에 적어요. 이름이 같은 다른 사람이나 가게일 수 있어요.");
