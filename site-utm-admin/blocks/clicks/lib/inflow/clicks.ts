import type { Kind } from "./classify";
import { call } from "./db";

export type ClickSummary = {
  buttons: { label: string; clicks: number; last: string }[];
  sources: { kind: Kind; source: string; medium: string; visits: number; clicks: number }[];
};
export async function saveClick(row: { label: string; path: string; kind: Kind; source: string; medium: string; campaign: string }) {
  await call("clicks", { body: row, prefer: "return=minimal" });
}
export async function getClicks(days: number): Promise<ClickSummary> {
  return (await call("rpc/click_summary", { body: { p_days: days } })).json();
}
