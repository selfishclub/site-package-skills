import type { ReactNode } from "react";
import { CHANNELS } from "../../lib/inflow/channels";
import { SOURCE_LABEL } from "../../lib/inflow/classify";
import s from "./admin.module.css";

export const name = (source: string) => SOURCE_LABEL[source] ?? source;
export const spot = (source: string, medium: string) =>
  CHANNELS.find((c) => c.source === source && c.medium === medium)?.label ?? (medium || "–");
export const time = (iso: string) =>
  new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });

export default function Table({ head, rows, empty }: { head: string[]; rows: ReactNode[][]; empty: string }) {
  if (!rows.length) return <p className={s.empty}>{empty}</p>;
  return (
    <div className={s.scroll}>
      <table>
        <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={typeof c === "number" ? s.num : undefined}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
