"use server";
import { revalidatePath } from "next/cache";
import { isLoggedIn } from "../../lib/inflow/auth";
import { isStatus, removeLead, setStatus } from "../../lib/inflow/leads";

// 화면이 숨겨져 있어도 주소로 부를 수 있으므로 매번 로그인했는지 본다
export async function setLeadStatus(form: FormData): Promise<void> {
  if (!(await isLoggedIn())) return;
  const status = String(form.get("status"));
  if (isStatus(status)) await setStatus(String(form.get("id")), status);
  revalidatePath("/admin");
}
export async function deleteLead(form: FormData): Promise<void> {
  if (!(await isLoggedIn())) return;
  await removeLead(String(form.get("id")));
  revalidatePath("/admin");
}
