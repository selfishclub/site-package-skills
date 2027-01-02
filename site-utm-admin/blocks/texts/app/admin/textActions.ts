"use server";
import { revalidatePath } from "next/cache";
import { isLoggedIn } from "../../lib/inflow/auth";
import { HIDE, saveText, SHOW, TEXTS } from "../../lib/inflow/texts";

export async function saveTextAction(_: string, form: FormData): Promise<string> {
  if (!(await isLoggedIn())) return "로그인이 끝났어요. 새로 고친 뒤 다시 들어와 주세요.";
  const key = String(form.get("key"));
  const item = TEXTS.find((t) => t.key === key);
  if (!item) return "고칠 수 없는 글이에요.";
  const value = String(form.get("value") ?? "").trim().slice(0, 500);
  if (item.kind === "show" && value !== SHOW && value !== HIDE) return "보이기나 숨기기 가운데 하나를 골라 주세요.";
  try { await saveText(key, value); }
  catch (error) {
    console.error("[글 저장 실패]", error instanceof Error ? error.message : error);
    return "저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.";
  }
  revalidatePath("/", "layout");
  return "저장했어요. 사이트를 새로 고치면 보여요.";
}
