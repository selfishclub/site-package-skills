#!/usr/bin/env node
// 사이트 뼈대: sources.md와 prd.md가 이미 있는 폴더에 Next.js 사이트를 만든다.
// create-next-app은 다른 파일이 있는 폴더에서 멈추므로, 잠깐 쓸 폴더에 만든 뒤 옮긴다. 있던 파일은 덮어쓰지 않는다.
// 사용: node start-site.mjs [--name 영어이름]
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const stop = (m) => { console.error(m); process.exit(1); };
if (!fs.existsSync("prd.md")) stop("prd.md가 없어요. PRD를 쓴 폴더에서 돌려 주세요.");
if (fs.existsSync("package.json")) stop("이미 사이트 코드가 있어요. 새로 만들지 말고 있는 코드를 읽고 이어서 만들어 주세요.");
const TMP = "new-site-tmp";
if (fs.existsSync(TMP)) stop(`${TMP} 폴더가 남아 있어요. 안을 확인하고 지운 뒤 다시 돌려 주세요.`);

const i = process.argv.indexOf("--name");
const fromPrd = (fs.readFileSync("prd.md", "utf8").match(/([a-z0-9][a-z0-9-]*)\.vercel\.app/) || [])[1];
const name = ((i > 0 && process.argv[i + 1]) || fromPrd || "my-site").toLowerCase();
if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) stop("이름은 영어 소문자, 숫자, -로만 적어 주세요.");

// 윈도우의 npx는 .cmd 파일이라 shell로 부른다. 넣는 값은 모두 위에서 정한 글자뿐이다
// 나온 글에는 「cd new-site-tmp」 같은 곧 없어질 안내가 있어서, 안 됐을 때만 보여 준다
const run = (cmd) => {
  console.log(`돌리는 중: ${cmd.split(" ").slice(0, 4).join(" ")} …`);
  const r = spawnSync(cmd, { shell: true, encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status !== 0) console.error((r.stdout || "") + (r.stderr || ""));
  return r.status === 0;
};
const blocked = "\nEPERM이나 ENOTFOUND가 보이면 코덱스가 연결을 막은 거예요. 같은 명령을 승인받아 다시 실행해 주세요.";
if (!run(`npx --yes create-next-app@latest ${TMP} --ts --app --tailwind --eslint --empty --use-npm --skip-install --disable-git --yes`)) {
  fs.rmSync(TMP, { recursive: true, force: true });
  stop(`사이트 뼈대를 만들지 못했어요.${blocked}`);
}

const kept = [];
for (const f of fs.readdirSync(TMP)) {
  if (f === ".gitignore") continue;
  if (fs.existsSync(f)) { kept.push(f); continue; }
  fs.renameSync(path.join(TMP, f), f);
}
const old = fs.existsSync(".gitignore") ? fs.readFileSync(".gitignore", "utf8") : "";
const fresh = fs.existsSync(path.join(TMP, ".gitignore")) ? fs.readFileSync(path.join(TMP, ".gitignore"), "utf8") : "";
const lines = new Set(old.split(/\r?\n/).map((l) => l.trim()));
const mine = ["소스/", "sources.md", "info-map.html", "prd-compare.html", "seo-check/", ".env*"].filter((l) => !lines.has(l) && !fresh.split(/\r?\n/).includes(l));
fs.writeFileSync(".gitignore", [old.trimEnd(), "# 나만 보는 파일", ...mine, "", fresh.trimEnd(), ""].join("\n").trimStart());
fs.rmSync(TMP, { recursive: true, force: true });
// Vercel CLI는 .gitignore를 보지 않는다. 이 파일이 없으면 모아 둔 자료와 .env까지 올라간다
const PRIVATE = ["소스", "sources.md", "prd.md", "info-map.html", "prd-compare.html", "seo-check", "admin-plan.md", "utm-links.md", ".env*"];
const hidden = fs.existsSync(".vercelignore") ? fs.readFileSync(".vercelignore", "utf8") : "";
const more = PRIVATE.filter((l) => !hidden.split(/\r?\n/).map((x) => x.trim()).includes(l));
if (more.length) fs.writeFileSync(".vercelignore", `${hidden.trimEnd()}\n${more.join("\n")}\n`.trimStart());

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
pkg.name = name;
fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n");
// 스킬이 많이 깔린 컴퓨터의 코덱스는 스킬 설명을 못 읽는다. 다음 일을 어느 스킬로 할지 이 폴더에 적어 둔다
const GUIDE = `
# 이 사이트에서 쓰는 스킬

아래 일을 부탁받으면 새로 짜지 말고, 먼저 그 스킬의 SKILL.md를 읽고 그대로 따른다. 코덱스는 ~/.agents/skills/, 클로드 코드는 ~/.claude/skills/ 에 있다.

- 어드민, 관리자 페이지, UTM 링크, 방문 경로, 신청 목록: site-utm-admin (바로 만들지 말고 이 스킬의 질문부터 시작한다)
- 구글과 네이버 색인 등록, 사이트 점검, 매일 측정, 도메인 바꾸기: site-index-measure
- PRD, 디자인 바꾸기, 글 고치기, 사이트 만들기, 공개, 이어서 하기: site-prd

인터넷에 올릴 때는 따로 말이 없으면 Vercel CLI로 한다. 방법은 세 스킬 모두 references/deploy.md에 있다.
`;
const guide = fs.existsSync("AGENTS.md") ? fs.readFileSync("AGENTS.md", "utf8") : "";
if (!guide.includes("site-utm-admin")) fs.writeFileSync("AGENTS.md", `${guide.trimEnd()}\n${GUIDE}`.trimStart());
if (!fs.existsSync(".git")) run("git init"); // 무엇이 올라갈지 git status로 볼 수 있게. 커밋은 하지 않는다
if (kept.length) console.log(`원래 있던 파일은 그대로 뒀어요: ${kept.join(", ")}`);
if (!run("npm install --no-audit --no-fund")) stop(`뼈대는 만들었는데 설치가 안 됐어요. npm install만 다시 돌려 주세요.${blocked}`);
console.log("\n뼈대가 됐어요. 여기서 멈추지 말고 references/build.md대로 prd.md의 글을 화면으로 만들어 주세요.");
