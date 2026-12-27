import { getTexts, TEXTS } from "../../lib/inflow/texts";

// 어드민에서 고친 글을 보여 준다. 비어 있으면 아무것도 안 나온다
export default async function SiteText({ name }: { name: string }) {
  let value = TEXTS.find((t) => t.key === name)?.first ?? "";
  try { value = (await getTexts())[name] ?? value; } catch {}
  return value ? <>{value}</> : null;
}
