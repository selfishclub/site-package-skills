#!/usr/bin/env node
// 확인받은 계획표(admin-plan.md)대로 어드민을 지금 사이트에 넣는다. 확인 전이면 아무것도 만들지 않고 멈춘다.
// 사용: node install.mjs [사이트 폴더] [--dry]
// 나중에 칸을 더할 때는 계획표를 고치고 확인받은 뒤 같은 명령을 쓴다. 이미 있는 파일은 덮어쓰지 않는다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readPlan } from "./plan.mjs";

const args = process.argv.slice(2);
const dry = args.includes("--dry");
const extra = args.filter((a) => a.startsWith("--") && a !== "--dry");
const root = path.resolve(args.find((a) => !a.startsWith("--")) ?? ".");
const skill = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const assets = path.join(skill, "assets");
const MARK = "// install.mjs가 쓰는 파일.";
const stop = (msg) => { console.error(`멈춤: ${msg}`); process.exit(1); };

if (extra.length) stop(`${extra.join(", ")}은 쓰지 않아요. 붙일 기능은 admin-plan.md의 「기능 이름」에 적어요.`);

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

// 어떤 칸을 붙일지: 이미 붙어 있던 칸 + 계획표에서 고른 칸
const plan0 = readPlan(root);
if (plan0.problem) stop(plan0.problem);
const { utm } = plan0;
const ALL = fs.readdirSync(path.join(skill, "blocks")).filter((d) => fs.existsSync(path.join(skill, "blocks", d, "block.json")));
const asked = plan0.blocks.filter((x) => ALL.includes(x));
const custom = plan0.blocks.filter((x) => !ALL.includes(x));
const adminDir = path.join(root, base, "app", "admin");
const registry = path.join(adminDir, "blocks.ts");
const ours = fs.existsSync(registry) && fs.readFileSync(registry, "utf8").startsWith(MARK);
const before0 = ours ? [...fs.readFileSync(registry, "utf8").matchAll(/id: "([a-z-]+)"/g)].map((m) => m[1]) : [];
const blocks = [...new Set([...before0, ...asked])];
const info = Object.fromEntries(ALL.map((b) => [b, JSON.parse(fs.readFileSync(path.join(skill, "blocks", b, "block.json"), "utf8"))]));

const list = (dir) => fs.readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? list(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const from = (dir) => list(dir)
  .filter((f) => !["env.example", "blocks.ts", "utm.ts", "block.json", "block.sql", ".DS_Store"].includes(path.basename(f)) && !path.relative(dir, f).startsWith("supabase"))
  .map((f) => ({ from: f, to: path.join(root, base, path.relative(dir, f)) }));
const plan = [...from(assets), ...asked.flatMap((b) => from(path.join(skill, "blocks", b)))];

// 처음 넣을 때 겹치는 것이 있으면 멈춘다. 이미 이 어드민이 있으면 고쳐 둔 파일을 그대로 두고 새 칸만 더한다
const different = plan.filter(({ from, to }) => fs.existsSync(to) && !fs.readFileSync(to).equals(fs.readFileSync(from)));
if (!ours && fs.existsSync(adminDir)) stop("app/admin에 이미 다른 어드민이 있어서 아무것도 바꾸지 않았어요.");
if (!ours && different.length) stop(`내용이 다른 파일이 이미 있어서 아무것도 바꾸지 않았어요.\n- ${different.map(({ to }) => path.relative(root, to)).join("\n- ")}`);

for (const { from, to } of plan) {
  const isNew = !fs.existsSync(to);
  if (isNew) console.log(`새로 ${path.relative(root, to)}`);
  if (isNew && !dry) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); }
}
if (different.length) console.log(`고쳐 둔 파일은 그대로 뒀어요: ${different.map(({ to }) => path.relative(root, to)).join(", ")}`);

// 칸 목록과 SQL은 고른 칸에 맞춰 다시 쓴다
const write = (file, body) => {
  console.log(`맞춤 ${path.relative(root, file)}`);
  if (!dry) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, body); }
};
const own = blocks.filter((b) => !info[b]);
if (own.length) console.log(`직접 만든 칸(${own.join(", ")})이 있어서 칸 목록은 고치지 않았어요. 새 칸을 app/admin/blocks.ts에 손으로 더해 주세요.`);
else write(registry, fs.readFileSync(path.join(assets, "app", "admin", "blocks.ts"), "utf8")
  .replace('import type { ComponentType } from "react";\n', (m) => m + blocks.map((b) => `import ${info[b].panel} from "./${info[b].panel}";\n`).join(""))
  .replace("Block[] = [];", () => blocks.length ? `Block[] = [\n${blocks.map((b) => `  { id: "${b}", title: "${info[b].title}", Panel: ${info[b].panel} },`).join("\n")}\n];` : "Block[] = [];"));
write(path.join(root, base, "lib", "inflow", "utm.ts"), fs.readFileSync(path.join(assets, "lib", "inflow", "utm.ts"), "utf8").replace("boolean = true", `boolean = ${utm}`));
const main = fs.readFileSync(path.join(assets, "supabase", "inflow.sql"), "utf8");
write(path.join(root, "supabase", "admin.sql"), [main.replace(/\nnotify pgrst[^\n]*\n?$/, "\n"), ...blocks.filter((b) => info[b]).map((b) => fs.readFileSync(path.join(skill, "blocks", b, "block.sql"), "utf8")), "notify pgrst, 'reload schema';\n"].join("\n"));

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
console.log(dry ? "\n미리 보기예요. 바꾼 것은 없어요." : `\n다음\n${utm ? "- 루트 layout의 <body> 안에 <VisitTracker />를 넣으세요.\n" : "- UTM은 「아니오」라서 방문을 기록하지 않아요. <VisitTracker />를 넣지 마세요.\n"}${asked.map((b) => `- [${info[b].title}] ${info[b].next}\n`).join("")}${custom.map((b) => `- [${b}] 직접 만들 칸이에요. references/custom-block.md를 보세요.\n`).join("")}- supabase/admin.sql을 Supabase에서 실행하세요. 이미 했어도 한 번 더 돌리면 새 칸만 더해지고 기록은 그대로예요.`);
