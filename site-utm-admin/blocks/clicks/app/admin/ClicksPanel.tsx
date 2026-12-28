import { KIND_LABEL } from "../../lib/inflow/classify";
import { getClicks, type ClickSummary } from "../../lib/inflow/clicks";
import { UTM } from "../../lib/inflow/utm";
import Table, { name, spot, time } from "./Table";
import s from "./admin.module.css";

export default async function ClicksPanel({ days }: { days: number }) {
  let data: ClickSummary;
  try { data = await getClicks(days); }
  catch (error) {
    console.error("[어드민 · 버튼]", error instanceof Error ? error.message : error);
    return <p className={s.error} role="alert">버튼 기록을 불러오지 못했어요. supabase/admin.sql을 다시 실행했는지 확인해 주세요.</p>;
  }
  return (
    <>
      <p className={s.note}>{UTM && "많이 들어온 곳과 많이 누른 곳은 다를 수 있어요. 누른 손님이 많은 곳에 먼저 힘을 써요. "}한 사람이 여러 번 누르면 여러 번 세요.</p>
      <Table empty="아직 누른 버튼이 없어요." head={["버튼", "누른 횟수", "마지막"]} rows={data.buttons.map((b) => [b.label, b.clicks, time(b.last)])} />
      {UTM && <Table empty="아직 방문이 없어요." head={["구분", "온 곳", "자리", "방문", "누름"]}
        rows={data.sources.map((r) => [KIND_LABEL[r.kind], name(r.source), spot(r.source, r.medium), r.visits, r.clicks])} />}
    </>
  );
}
