import type { Kind } from "./classify";
import { call } from "./db";

export const STATUS = { new: "새로 왔어요", contacted: "연락했어요", done: "끝났어요" } as const;
export type Status = keyof typeof STATUS;
export type Lead = {
  id: number; created_at: string; name: string; contact: string; message: string;
  status: Status; kind: Kind; source: string; medium: string; campaign: string;
};
export const isStatus = (v: string): v is Status => Object.hasOwn(STATUS, v);
// 어드민에서 온 번호가 숫자일 때만 쓴다
const one = (id: string) => { if (!/^\d{1,15}$/.test(id)) throw new Error("번호가 이상해요"); return `leads?id=eq.${id}`; };

export async function addLead(l: Pick<Lead, "name" | "contact" | "message" | "kind" | "source" | "medium" | "campaign">): Promise<boolean> {
  const body = Object.fromEntries(Object.entries(l).map(([k, v]) => [`p_${k}`, v]));
  return (await (await call("rpc/add_lead", { body })).json()) === true;
}
export async function getLeads(): Promise<Lead[]> {
  return (await call("leads?select=id,created_at,name,contact,message,status,kind,source,medium,campaign&order=id.desc&limit=100", { method: "GET" })).json();
}
export async function setStatus(id: string, status: Status) { await call(one(id), { method: "PATCH", body: { status }, prefer: "return=minimal" }); }
export async function removeLead(id: string) { await call(one(id), { method: "DELETE", prefer: "return=minimal" }); }
