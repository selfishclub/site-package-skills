import { getTexts, HIDE, SHOW, TEXTS } from "../../lib/inflow/texts";
import TextForm from "./TextForm";
import s from "./admin.module.css";

export default async function TextsPanel() {
  let values: Record<string, string>;
  try { values = await getTexts(true); }
  catch (error) {
    console.error("[어드민 · 글]", error instanceof Error ? error.message : error);
    return <p className={s.error} role="alert">글을 불러오지 못했어요. supabase/admin.sql을 다시 실행했는지 확인해 주세요.</p>;
  }
  return (
    <>
      <p className={s.note}>글을 비워서 저장하면 그 줄이 사라져요. 「숨기기」로 바꾼 부분은 지워지지 않고 안 보이기만 해요. 검색 제목과 글 제목은 여기서 바꾸지 않아요.</p>
      {TEXTS.map((t) => <TextForm key={t.key} name={t.key} label={t.label} value={values[t.key]} choices={t.kind === "show" ? [SHOW, HIDE] : undefined} />)}
    </>
  );
}
