#!/usr/bin/env node
// 유입 어드민이 실제로 도는지 본다. 시험 방문 1개를 남긴다(utm_campaign=test).
// 사용: node verify.mjs http://localhost:3000
const base = process.argv[2];
if (!base) { console.error("주소를 넣어 주세요. 예: node verify.mjs http://localhost:3000"); process.exit(1); }
const { origin } = new URL(base);
let failed = 0;
const say = (ok, name, hint = "") => { if (!ok) failed++; console.log(`${ok ? "○" : "✕"} ${name}${ok || !hint ? "" : `\n   → ${hint}`}`); };
const visit = (headers) => fetch(`${origin}/api/inflow/visit`, {
  method: "POST", headers: { "content-type": "application/json", "user-agent": "Mozilla/5.0 inflow-verify", ...headers },
  body: JSON.stringify({ path: "/", referrer: "", source: "test", medium: "verify", campaign: "test" }),
});

try {
  const saved = await visit({ origin });
  say(saved.status === 204, `시험 방문 저장 (${saved.status})`, "서버 기록의 [유입 기록 실패] 줄을 보세요. SQL 실행과 .env.local의 세 값을 확인하세요.");
  const outside = await visit({ origin: "https://example.com" });
  say(outside.status === 403, `다른 사이트에서 보낸 기록은 거절 (${outside.status})`);
  const admin = await fetch(`${origin}/admin`);
  const html = await admin.text();
  say(admin.ok && !html.includes("전체 방문"), "비밀번호 없이는 숫자가 안 보임");
  say(html.includes('type="password"'), "비밀번호 칸이 보임", "ADMIN_PASSWORD를 12자 이상으로 넣고 서버를 다시 켜세요.");
  say(/<meta name="robots" content="noindex/.test(html), "어드민은 검색에 나오지 않게 표시됨");
  const home = await (await fetch(origin)).text();
  const scripts = [...new Set([...home.matchAll(/src="(\/_next\/[^"]+\.js[^"]*)"/g)].map((m) => m[1]))];
  const code = (await Promise.all(scripts.map(async (s) => (await fetch(origin + s)).text()))).join("\n");
  say(code.includes("/api/inflow/visit"), "방문 기록 장치가 첫 화면에 들어 있음", "루트 layout의 <body> 안에 <VisitTracker />를 넣으세요.");
  say(!/sb_secret_|SUPABASE_SECRET_KEY/.test(home + code), "열쇠가 브라우저 코드에 없음");
} catch (error) {
  say(false, "주소가 열리지 않음", error.cause?.code ?? error.message);
}
console.log(failed ? `\n${failed}개를 고쳐야 해요.` : "\n모두 됐어요. 이제 어드민에서 만든 링크를 휴대폰으로 눌러 보세요.");
process.exitCode = failed ? 1 : 0;
