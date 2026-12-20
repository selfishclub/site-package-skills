"use server";
import { redirect } from "next/navigation";
import { logIn, logOut } from "../../lib/inflow/auth";

export async function logInAction(_: string, form: FormData): Promise<string> {
  if (!(await logIn(String(form.get("password") ?? "").slice(0, 200)))) return "비밀번호가 맞지 않아요.";
  redirect("/admin");
}

export async function logOutAction(): Promise<void> {
  await logOut();
  redirect("/admin");
}
