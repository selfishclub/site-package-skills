#!/usr/bin/env node
// 매일 묻기: 어사이드가 로그인하지 않은 창에서 재는 질문을 구글에 한 번씩 묻고, AI 답에 내 이름이나 주소가 있는지 본다.
// 쓰기: node ask.mjs https://내주소 --name "내 이름,가게 이름" [--q 1] [--save] [--show] [--out seo-check]
// 주소와 이름은 처음 한 번만 적으면 기억한다. 그다음부터는 node ask.mjs --save
// --save가 있을 때만 적는다. 사용자가 「저절로 적어도 돼요」라고 했을 때만 붙인다.
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { normalizeUrl, parseArgs, readJson, writeJson } from "./lib.mjs";

const args = parseArgs(process.argv.slice(2));
const stop = (msg) => {
  console.error(msg);
  process.exit(1);
};
const HAND = "남은 질문은 시크릿 창에서 직접 물어보고, 본 대로 알려 주세요.";
const WHERE = "구글 AI 답";
const dir = path.resolve(args.out || "seo-check");
const file = path.join(dir, "measure.json");
const data = readJson(file, null);
const questions = data?.questions || [];
if (!questions.length) stop("먼저 measure.mjs plan 으로 질문 3개를 정해 주세요.");
const url = normalizeUrl(args._[0] || data.site?.url);
const names = (typeof args.name === "string" ? args.name.split(",") : data.site?.names || []).map((s) => s.trim()).filter((s) => s.length > 1);
if (!url || !names.length) stop('이렇게 써요: node ask.mjs https://내주소 --name "내 이름,가게 이름"');
const only = args.q === undefined ? 0 : Number(args.q);
if (args.q !== undefined && !(only >= 1 && only <= questions.length)) stop(`--q 는 1에서 ${questions.length} 사이예요.`);

const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
const save = (change) => { const fresh = readJson(file, data); change(fresh); writeJson(file, fresh); };
save((d) => { d.site = { url, names }; });
// 하루에 한 번만 묻는다. 여러 번 물으면 구글이 사람인지 확인한다
const done = data.asked?.date === today ? data.asked : { date: today, q: [] };
if (done.blocked) stop(`오늘은 구글이 사람인지 확인해서 멈췄어요. 내일 다시 물어요. ${HAND}`);
const list = questions.map((text, i) => ({ id: i + 1, text })).filter(({ id }) => (only ? only === id : true) && !done.q.includes(id));
if (!list.length) { console.log("오늘은 이미 물었어요. 하루에 한 번이면 돼요."); process.exit(0); }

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
  // 출처 카드. 구글이 주소를 가려 둬서 카드에 적힌 사이트 이름과 제목을 읽는다
  const cards = [...box.querySelectorAll("li")].map((li) => {
    const a = li.querySelector("a[aria-label][href]");
    if (!a || /^(#|\/search)/.test(a.getAttribute("href"))) return null;
    // 눈에 안 보이는 글자만 든 칸이 섞여 있어 지우고 본다
    const site = [...li.querySelectorAll("span")].filter((e) => !e.children.length).map((e) => e.textContent.replace(/[\u200b-\u200f\u2060\ufeff]/g, "").trim()).find(Boolean) || "";
    return { li, site, title: a.getAttribute("aria-label").trim() };
  }).filter(Boolean);
  // 답 글만 본다. 출처 카드의 제목에 있는 이름은 「답에 이름이 나왔다」가 아니다
  let body = box.innerText;
  for (const c of cards) if (c.li.innerText.trim()) body = body.replace(c.li.innerText, " ");
  const text = body.replace(/\s+/g, " ");
  if (/AI 개요를 (사용할|생성할|표시할) 수 없/.test(text)) return { state: "none" };
  const low = text.toLowerCase();
  const at = names.map((n) => low.indexOf(n.toLowerCase())).filter((i) => i >= 0).sort((a, b) => a - b)[0];
  const mine = (site) => { const v = site.toLowerCase(); return v.replace(/^www\./, "").startsWith(host) || names.some((n) => v.includes(n.toLowerCase())); };
  const link = low.includes(host) || cards.some((c) => mine(c.site));
  // 대신 근거로 쓰인 곳. 왜 안 나왔는지 볼 때 제목으로 찾아 연다
  const pages = [...new Set(cards.filter((c) => !mine(c.site)).map((c) => c.site && !c.title.startsWith(c.site) ? `${c.site} · ${c.title}` : c.title))].slice(0, 8);
  // 출처 목록은 답 글보다 늦게 뜬다. 떴는지 함께 알려 준다
  const listed = cards.length > 0;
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
  return { state: "ok", len: text.length, name: at !== undefined, link, pages, listed, near: at === undefined ? "" : text.slice(Math.max(0, at - 50), at + 90) };
}

const code = (q) => `
const P=${JSON.stringify(PROFILE)};
if(!(await subProfiles.list()).some(x=>x.name===P)) await subProfiles.create(P);
const t=await openTab(${JSON.stringify("https://www.google.com/search?hl=ko&q=" + encodeURIComponent(q))},{subProfile:P,waitUntil:'domcontentloaded'});
${args.show ? "await Promise.resolve(focusTab(t)).catch(()=>{});" : ""}
let r={state:'none'},last=-1;
for(let i=0;i<14;i++){ await sleep(1200); r=await t.evaluate(${readAnswer.toString()},${JSON.stringify({ names, host })}).catch(()=>({state:'none'})); if(r.state==='blocked') break; if(r.state==='ok'&&r.listed&&r.len>250&&r.len===last&&i>4) break; last=r.len??-1; }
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
for (const { id, text: q } of list) {
  const r = await aside(code(q));
  if (r.state === "missing") stop(`어사이드 명령(aside)을 찾지 못했어요. ${HAND}`);
  if (r.state === "blocked") {
    save((d) => { d.asked = { ...done, blocked: true }; });
    stop(`구글이 사람인지 확인하고 있어요. 짧은 시간에 여러 번 물으면 그래요. 보안 확인은 사람만 할 수 있어서 여기서 멈춰요. 오늘은 다시 돌리지 않아요. ${HAND}`);
  }
  if (r.state === "error") {
    if (/EPERM|ECONNREFUSED|not permitted/i.test(r.out)) stop("어사이드에 연결하지 못했어요. 어사이드가 켜져 있는지 보고, 코덱스라면 같은 명령을 승인받아 다시 실행해 주세요.");
    if (/not connected to the daemon/i.test(r.out)) stop("어사이드 창이 닫혀 있어요. 어사이드를 열어 창을 하나 띄운 뒤 같은 명령을 다시 실행해 주세요.");
    stop(`어사이드가 답하지 않았어요. ${HAND}\n${String(r.out).trim().slice(-300)}`);
  }
  done.q.push(id);
  save((d) => { d.asked = done; });
  console.log(`질문 ${id}. ${q}`);
  let found = "none";
  let note = "";
  // 출처 목록을 못 읽었는데 이름도 없으면 「안 나왔다」고 할 수 없다
  const unsure = r.state === "ok" && !r.listed && !r.name && !r.link;
  if (r.state === "none") console.log("  이번에는 구글 AI 답이 안 떴어요. 안 나온 것과 달라서 세지 않아요.");
  else {
    found = r.name || r.link ? "yes" : "no";
    console.log(`  내 이름: ${r.name ? "있어요" : "없어요"} · 내 사이트: ${r.link ? "있어요" : r.listed ? "없어요" : "못 읽었어요. 출처는 화면에서 직접 봐 주세요"}`);
    if (r.near) console.log(`  본 글: …${r.near}…`);
    if (r.pages.length) console.log(`  대신 쓰인 곳: ${r.pages.join(" · ")}`);
    note = [r.name && "이름", r.link && "출처"].filter(Boolean).join(", ") || (r.pages.length ? `대신 쓰인 곳: ${r.pages.slice(0, 3).join(" · ")}` : "");
  }
  if (unsure) console.log("  확실하지 않아서 적지 않았어요.\n");
  else if (args.save) {
    const p = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "measure.mjs"), "add", "--q", String(id), "--where", WHERE, "--found", found, ...(note ? [`--note=${note.replaceAll("=", " ")}`] : []), "--out", dir], { encoding: "utf8" });
    console.log(p.status === 0 ? "  적었어요.\n" : `  적지 못했어요: ${p.stderr.trim()}\n`);
  } else console.log(`  적을 때: measure.mjs add --q ${id} --where "${WHERE}" --found ${found}\n`);
}
console.log("이름이 같은 다른 사람이나 가게일 수 있어요. 「본 글」을 보고 다르면 고쳐 적어요.");
