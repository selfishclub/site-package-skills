import { KIND_LABEL } from "../../lib/inflow/classify";
import { getLeads, STATUS, type Lead } from "../../lib/inflow/leads";
import { UTM } from "../../lib/inflow/utm";
import DeleteLead from "./DeleteLead";
import { setLeadStatus } from "./leadActions";
import { name, spot, time } from "./Table";
import s from "./admin.module.css";

export default async function LeadsPanel() {
  let leads: Lead[];
  try { leads = await getLeads(); }
  catch (error) {
    console.error("[어드민 · 신청]", error instanceof Error ? error.message : error);
    return <p className={s.error} role="alert">신청을 불러오지 못했어요. supabase/admin.sql을 다시 실행했는지 확인해 주세요.</p>;
  }
  if (!leads.length) return <p className={s.empty}>아직 들어온 신청이 없어요. 사이트에서 하나 보내 보세요.</p>;
  return (
    <>
      <p className={s.note}>기간과 상관없이 최근 100개까지 보여요. 새로 온 것 {leads.filter((l) => l.status === "new").length}개. 다 쓴 개인정보는 지워 주세요.</p>
      {leads.map((l) => (
        <article key={l.id} className={s.lead}>
          <header><b>{l.name}</b><span>{time(l.created_at)}{UTM && ` · ${KIND_LABEL[l.kind]} · ${name(l.source)}${l.medium ? ` · ${spot(l.source, l.medium)}` : ""}`}</span></header>
          <p>{l.contact}</p>
          {l.message && <p>{l.message}</p>}
          <div className={s.row}>
            {(Object.entries(STATUS) as [keyof typeof STATUS, string][]).map(([key, label]) => (
              <form key={key} action={setLeadStatus}>
                <input type="hidden" name="id" value={l.id} /><input type="hidden" name="status" value={key} />
                <button aria-pressed={l.status === key}>{label}</button>
              </form>
            ))}
            <DeleteLead id={l.id} name={l.name} />
          </div>
        </article>
      ))}
    </>
  );
}
