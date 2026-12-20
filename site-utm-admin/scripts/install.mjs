#!/usr/bin/env node
// 유입 어드민 파일을 지금 사이트에 넣는다. 이미 있는 파일은 절대 덮어쓰지 않는다.
// 사용: node install.mjs [사이트 폴더] [--dry]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const dry = args.includes("--dry");
const root = path.resolve(args.find((a) => !a.startsWith("--")) ?? ".");
const assets = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "assets");
const stop = (msg) => { console.error(`멈춤: ${msg}`); process.exit(1); };

let pkg;
try { pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")); }
catch { stop("package.json이 없어요. 사이트 코드 폴더에서 돌려 주세요."); }
const deps = { ...pkg.dependencies, ...pkg.devDependencies };
if (!deps.next) stop("Next.js 사이트가 아니에요. SKILL.md의 「Next.js가 아니면」을 보세요.");
const major = Number(String(deps.next).match(/\d+/)?.[0]);
if (major && major < 15) stop(`Next.js ${major}은 지원하지 않아요. 15 이상이 필요해요.`);
if (!fs.existsSync(path.join(root, "tsconfig.json"))) stop("TypeScript 사이트가 아니에요(tsconfig.json 없음).");

const base = ["", "src"].find((d) => fs.existsSync(path.join(root, d, "app")));
if (base === undefined) stop("app 폴더가 없어요. App Router를 쓰는 사이트여야 해요.");

const list = (dir) => fs.readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? list(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const plan = list(assets).filter((f) => path.basename(f) !== "env.example").map((from) => {
  const rel = path.relative(assets, from);
  return { from, to: path.join(root, rel.startsWith("supabase") ? "" : base, rel) };
});

const different = plan.filter(({ from, to }) => fs.existsSync(to) && !fs.readFileSync(to).equals(fs.readFileSync(from)));
const adminDir = path.join(root, base, "app", "admin");
const otherAdmin = fs.existsSync(adminDir) && !fs.existsSync(path.join(adminDir, "admin.module.css"));
if (different.length || otherAdmin) {
  const names = otherAdmin ? ["app/admin (이미 다른 어드민이 있어요)"] : different.map(({ to }) => path.relative(root, to));
  stop(`내용이 다른 파일이 이미 있어서 아무것도 바꾸지 않았어요.\n- ${names.join("\n- ")}`);
}

for (const { from, to } of plan) {
  const isNew = !fs.existsSync(to);
  console.log(`${isNew ? "새로" : "그대로"} ${path.relative(root, to)}`);
  if (isNew && !dry) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); }
}

// 열쇠를 적을 파일. 값은 사람이 직접 넣는다
const envFile = path.join(root, ".env.local");
const before = fs.existsSync(envFile) ? fs.readFileSync(envFile, "utf8") : "";
const example = fs.readFileSync(path.join(assets, "env.example"), "utf8");
const names = ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "ADMIN_PASSWORD"];
const missing = names.filter((n) => !new RegExp(`^\\s*(export\\s+)?${n}\\s*=`, "m").test(before));
if (missing.length) {
  console.log(`.env.local에 빈칸 추가: ${missing.join(", ")}`);
  const add = missing.length === names.length ? example : missing.map((n) => `${n}=\n`).join("");
  if (!dry) fs.writeFileSync(envFile, before + (before && !before.endsWith("\n") ? "\n" : "") + add);
}

const ignoreFile = path.join(root, ".gitignore");
const ignore = fs.existsSync(ignoreFile) ? fs.readFileSync(ignoreFile, "utf8") : "";
if (!/^\/?\.env(\*|\.local|\*\.local|\.\*)\s*$/m.test(ignore)) {
  console.log(".gitignore에 .env*.local 추가");
  if (!dry) fs.writeFileSync(ignoreFile, ignore + (ignore && !ignore.endsWith("\n") ? "\n" : "") + ".env*.local\n");
}
console.log(dry ? "\n미리 보기예요. 바꾼 것은 없어요." : "\n다음: 루트 layout의 <body> 안에 <VisitTracker />를 넣고, supabase/inflow.sql을 Supabase에서 실행하세요.");
