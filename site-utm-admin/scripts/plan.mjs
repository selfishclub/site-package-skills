// 어드민 계획표(admin-plan.md)를 읽는다. install.mjs와 verify.mjs가 같이 쓴다.
import fs from "node:fs";
import path from "node:path";

const read = (text, name) => text.match(new RegExp(`^[-*\\s]*\\**${name}\\**\\s*:\\s*\\**(.*?)\\**\\s*$`, "m"))?.[1].trim() ?? "";
const yes = (v) => /^(예|네|응)(?![가-힣])/.test(v);
const no = (v) => /^(아니오|아니요)(?![가-힣])/.test(v);

export function readPlan(root) {
  const file = path.join(root, "admin-plan.md");
  if (!fs.existsSync(file)) return { problem: "admin-plan.md가 없어요. 아직 만들 때가 아니에요. 어떤 어드민과 기능을 원하는지, UTM을 만들지 먼저 물어보고 계획표를 확인받으세요(SKILL.md 2~4단계)." };
  const text = fs.readFileSync(file, "utf8");
  const [names, utm, ok] = ["기능 이름", "UTM", "확인"].map((n) => read(text, n));
  if (!names) return { problem: "계획표에 「기능 이름」이 없어요. 어떤 기능을 원하는지 먼저 물어보세요(2단계). 없으면 「없음」이라고 적어요." };
  if (!yes(utm) && !no(utm)) return { problem: "계획표의 UTM이 「예」나 「아니오」가 아니에요. 만들지 먼저 물어보세요(3단계)." };
  if (!yes(ok)) return { problem: "계획표를 아직 확인받지 않았어요. 보여 주고 「예」를 받은 뒤 「확인: 예」로 바꾸세요(4단계)." };
  const blocks = names === "없음" ? [] : names.split(",").map((x) => x.trim()).filter(Boolean);
  const odd = blocks.filter((b) => !/^[a-z][a-z-]*$/.test(b));
  if (odd.length) return { problem: `기능 이름은 영어로 적어요: ${odd.join(", ")} (clicks, leads, texts나 직접 정한 이름)` };
  if (!blocks.length && no(utm)) return { problem: "고른 기능도 UTM도 없어서 만들 것이 없어요. 지금은 어드민이 없어도 괜찮아요." };
  return { blocks: [...new Set(blocks)], utm: yes(utm) };
}
