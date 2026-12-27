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

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
pkg.name = name;
fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n");
if (!fs.existsSync(".git")) run("git init"); // 무엇이 올라갈지 git status로 볼 수 있게. 커밋은 하지 않는다
if (kept.length) console.log(`원래 있던 파일은 그대로 뒀어요: ${kept.join(", ")}`);
if (!run("npm install --no-audit --no-fund")) stop(`뼈대는 만들었는데 설치가 안 됐어요. npm install만 다시 돌려 주세요.${blocked}`);
console.log("\n뼈대가 됐어요. 여기서 멈추지 말고 references/build.md대로 prd.md의 글을 화면으로 만들어 주세요.");
