"use client";
import { useState, type FormEvent } from "react";
import s from "./LeadForm.module.css";

type Props = {
  title: string;         // 예: 오픈 소식 받기
  purpose: string;       // 무엇에 쓰나. 예: 모집 소식을 알려 드리는 데만 써요
  keep: string;          // 언제까지 보관하나. 예: 모집이 끝나고 3개월 뒤 지워요
  button?: string;
  contactLabel?: string; // 예: 이메일
  message?: string;      // 물어볼 것이 더 있을 때만
};

// 모양은 사이트 디자인에 맞춰 바꾼다. 이름표(label), 동의, 숨긴 칸은 지우지 않는다
export default function LeadForm({ title, purpose, keep, button = "보내기", contactLabel = "연락처(전화번호나 이메일)", message }: Props) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "busy" | "error">("idle");

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setState("sending");
    let from = {};
    try { from = JSON.parse(sessionStorage.getItem("inflow_from") ?? "{}"); } catch {}
    try {
      const res = await fetch("/api/inflow/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...from, name: form.get("name"), contact: form.get("contact"), message: form.get("message"),
          website: form.get("website"), agree: form.get("agree") === "on",
        }),
      });
      setState(res.ok ? "done" : res.status === 429 ? "busy" : "error");
    } catch { setState("error"); }
  }

  if (state === "done") return <p role="status">잘 받았어요. 남겨 주신 연락처로 답할게요.</p>;
  return (
    <form onSubmit={send} className={s.form} aria-label={title}>
      <h3>{title}</h3>
      <label className={s.field}>이름<input name="name" required maxLength={40} autoComplete="name" /></label>
      <label className={s.field}>{contactLabel}<input name="contact" required minLength={5} maxLength={100} /></label>
      {message && <label className={s.field}>{message}<textarea name="message" maxLength={1000} rows={3} /></label>}
      <div hidden aria-hidden="true"><label>비워 두세요<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <p className={s.small}>이름과 연락처{message ? ", 적어 주신 내용" : ""}을 받아요. {purpose}. {keep}. 동의하지 않아도 되지만, 그러면 답을 드릴 수 없어요.</p>
      <label className={s.agree}><input type="checkbox" name="agree" required /><span>개인정보를 받는 것에 동의해요</span></label>
      <button disabled={state === "sending"}>{state === "sending" ? "보내는 중" : button}</button>
      {state === "busy" && <p role="alert">지금 신청이 몰렸어요. 1분 뒤에 다시 보내 주세요.</p>}
      {state === "error" && <p role="alert">보내지 못했어요. 적은 내용을 확인하고 다시 눌러 주세요.</p>}
    </form>
  );
}
