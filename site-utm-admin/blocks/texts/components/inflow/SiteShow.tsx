import type { ReactNode } from "react";
import { getTexts, HIDE, TEXTS } from "../../lib/inflow/texts";

// 어드민에서 「숨기기」로 바꾸면 감싼 부분이 사이트에서 사라진다. 지우는 것이 아니라서 언제든 다시 켤 수 있다
export default async function SiteShow({ name, children }: { name: string; children: ReactNode }) {
  let value = TEXTS.find((t) => t.key === name)?.first ?? "";
  try { value = (await getTexts())[name] ?? value; } catch {}
  return value === HIDE ? null : <>{children}</>;
}
