"use client";
import { useActionState } from "react";
import { saveTextAction } from "./textActions";
import s from "./admin.module.css";

export default function TextForm({ name, label, value, choices }: { name: string; label: string; value: string; choices?: string[] }) {
  const [message, action, pending] = useActionState(saveTextAction, "");
  return (
    <form action={action} className={s.text}>
      <input type="hidden" name="key" value={name} />
      <label htmlFor={`text-${name}`}>{label}</label>
      {choices ? (
        <select key={value} id={`text-${name}`} name="value" defaultValue={value}>
          {choices.map((c) => <option key={c}>{c}</option>)}
        </select>
      ) : (
        <textarea key={value} id={`text-${name}`} name="value" defaultValue={value} maxLength={500} />
      )}
      <button disabled={pending}>{pending ? "저장하는 중" : "저장"}</button>
      <p role="status">{message}</p>
    </form>
  );
}
