#!/usr/bin/env node
// .env.local의 어드민 값 세 개만 Vercel(Production)에 넣는다. 값은 화면에 나오지 않는다.
// 사용: node env-up.mjs --check   값이 다 있는지만 보기
//       node env-up.mjs           Vercel에 넣기 (vercel link가 된 폴더에서)
import fs from "node:fs";
import { spawnSync } from "node:child_process";

const NAMES = ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "ADMIN_PASSWORD"];
const stop = (m) => { console.error(m); process.exit(1); };
if (!fs.existsSync(".env.local")) stop(".env.local이 없어요. 사이트 폴더에서 돌려 주세요.");

const found = {};
for (const line of fs.readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
  if (m && NAMES.includes(m[1])) found[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
}
const empty = NAMES.filter((n) => !found[n]);
for (const n of NAMES) console.log(`${found[n] ? "○" : "✕"} ${n}`);
if (empty.length) stop(`비어 있는 값이 있어요: ${empty.join(", ")}. .env.local에 직접 넣어 주세요.`);
if (found.ADMIN_PASSWORD.length < 12) stop("ADMIN_PASSWORD가 12자보다 짧아요. 더 길게 정해 주세요.");
if (process.argv.includes("--check")) process.exit(0);
if (!fs.existsSync(".vercel/project.json")) stop("아직 Vercel 프로젝트와 연결되지 않았어요. references/deploy.md의 3번부터 해 주세요.");

// 값은 명령 줄에 적지 않고 stdin으로 넘긴다. 명령 줄에 적으면 터미널 기록에 남는다
// 윈도우의 npx는 .cmd 파일이라 shell로 부른다. 명령에 들어가는 값은 모두 위에서 정한 이름뿐이다
for (const n of NAMES) {
  const r = spawnSync(`npx --yes vercel@latest env add ${n} --environment production --sensitive --force --yes`, {
    shell: true, encoding: "utf8", input: found[n],
  });
  if (r.status !== 0) {
    let why = (r.stderr || "") + (r.stdout || "");
    for (const v of Object.values(found)) why = why.split(v).join("(가림)");
    stop(`${n}을 넣지 못했어요.\n${why.trim()}`);
  }
  console.log(`넣음: ${n}`);
}
console.log("\n다 넣었어요. 다시 올려야 적용돼요: npx --yes vercel@latest deploy --prod --yes");
