"use client";
import { deleteLead } from "./leadActions";
import s from "./admin.module.css";

export default function DeleteLead({ id, name }: { id: number; name: string }) {
  return (
    <form action={deleteLead} style={{ marginLeft: "auto" }} onSubmit={(e) => { if (!window.confirm(`${name} 님의 신청을 지울까요? 되돌릴 수 없어요.`)) e.preventDefault(); }}>
      <input type="hidden" name="id" value={id} />
      <button className={s.danger}>지우기</button>
    </form>
  );
}
