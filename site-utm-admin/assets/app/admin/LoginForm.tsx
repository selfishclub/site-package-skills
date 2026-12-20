"use client";
import { useActionState } from "react";
import { logInAction } from "./actions";
import s from "./admin.module.css";

export default function LoginForm() {
  const [message, action, pending] = useActionState(logInAction, "");
  return (
    <form action={action} className={s.login}>
      <label htmlFor="password">비밀번호</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required />
      <button disabled={pending}>{pending ? "확인하는 중" : "들어가기"}</button>
      <p role="alert" className={s.error}>{message}</p>
    </form>
  );
}
