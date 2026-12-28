#!/usr/bin/env node
// 어드민이 계획표(admin-plan.md)대로 도는지 본다. 사이트 폴더에서 돌린다.
// 사용: node verify.mjs http://localhost:3000   (UTM이 있으면 시험 방문 1개, leads가 있으면 시험 신청 1개를 남긴다)
import { readPlan } from "./plan.mjs";

const base = process.argv[2];
if (!base) { console.error("주소를 넣어 주세요. 예: node verify.mjs http://localhost:3000"); process.exit(1); }
const { origin } = new URL(base);
const plan = readPlan(process.cwd());
if (plan.problem) { console.error(plan.problem); process.exit(1); }
const { blocks, utm } = plan;
const FROM = { referrer: "", source: "test", medium: "verify", campaign: "test" };
let failed = 0;
const say = (ok, name, hint = "") => { if (!ok) failed++; console.log(`${ok ? "○" : "✕"} ${name}${ok || !hint ? "" : `\n   → ${hint}`}`); };
const send = (what, body, headers = { origin }) => fetch(`${origin}/api/inflow/${what}`, {
  method: "POST", headers: { "content-type": "application/json", "user-agent": "Mozilla/5.0 inflow-verify", ...headers },
  body: JSON.stringify({ path: "/", ...FROM, ...body }),
});
const visit = (headers) => send("visit", {}, headers);

try {
  if (utm) {
    const saved = await visit({ origin });
    say(saved.status === 204, `시험 방문 저장 (${saved.status})`, "서버 기록의 [유입 기록 실패] 줄을 보세요. SQL 실행과 .env.local의 세 값을 확인하세요.");
    const outside = await visit({ origin: "https://example.com" });
    say(outside.status === 403, `다른 사이트에서 보낸 기록은 거절 (${outside.status})`);
  }
  if (blocks.includes("clicks")) {
    const click = await send("click", { label: "시험 버튼" });
    say(click.status === 204, `시험 버튼 누름 저장 (${click.status})`, "supabase/admin.sql을 다시 실행했는지 보세요.");
  }
  if (blocks.includes("leads")) {
    const lead = { name: "시험", contact: "test@example.com", message: "확인용이에요. 지워도 돼요." };
    const no = await send("lead", lead);
    say(no.status === 400, `동의하지 않은 신청은 저장하지 않음 (${no.status})`);
    const yes = await send("lead", { ...lead, agree: true });
    say(yes.status === 204, `시험 신청 저장 (${yes.status})`, "supabase/admin.sql을 다시 실행했는지 보세요.");
    const far = await send("lead", { ...lead, agree: true }, { origin: "https://example.com" });
    say(far.status === 403, `다른 사이트에서 보낸 신청은 거절 (${far.status})`);
  }
  const admin = await fetch(`${origin}/admin`);
  const html = await admin.text();
  say(admin.ok && !html.includes("전체 방문") && !html.includes("test@example.com"), "비밀번호 없이는 숫자와 신청이 안 보임");
  say(html.includes('type="password"'), "비밀번호 칸이 보임", "ADMIN_PASSWORD를 12자 이상으로 넣고 서버를 다시 켜세요.");
  say(/<meta name="robots" content="noindex/.test(html), "어드민은 검색에 나오지 않게 표시됨");
  const home = await (await fetch(origin)).text();
  const scripts = [...new Set([...home.matchAll(/src="(\/_next\/[^"]+\.js[^"]*)"/g)].map((m) => m[1]))];
  const code = (await Promise.all(scripts.map(async (s) => (await fetch(origin + s)).text()))).join("\n");
  if (utm) say(code.includes("/api/inflow/visit"), "방문 기록 장치가 첫 화면에 들어 있음", "루트 layout의 <body> 안에 <VisitTracker />를 넣으세요.");
  if (blocks.includes("clicks")) say(code.includes("/api/inflow/click"), "버튼 기록 장치가 첫 화면에 들어 있음", "루트 layout의 <body> 안에 <ClickTracker />를 넣으세요.");
  if (blocks.includes("clicks")) say(/data-track="[^"]+"/.test(home), "이름을 붙인 버튼이 있음", "세고 싶은 버튼에 data-track=\"카톡 문의\"처럼 넣으세요.");
  say(!/sb_secret_|SUPABASE_SECRET_KEY/.test(home + code), "열쇠가 브라우저 코드에 없음");
} catch (error) {
  say(false, "주소가 열리지 않음", error.cause?.code ?? error.message);
}
console.log(failed ? `\n${failed}개를 고쳐야 해요.` : `\n모두 됐어요.${blocks.includes("leads") ? " 어드민에서 「시험」 신청을 지워 주세요." : ""}${utm ? " 이제 어드민에서 만든 링크를 휴대폰으로 눌러 보세요." : ""}`);
process.exitCode = failed ? 1 : 0;
