"use client";
import { useState } from "react";
import { CHANNELS, PLAN } from "../../lib/inflow/channels";
import { cleanTag } from "../../lib/inflow/classify";
import s from "./admin.module.css";

export default function LinkMaker({ siteUrl }: { siteUrl: string }) {
  const [path, setPath] = useState(PLAN.path);
  const [campaign, setCampaign] = useState(PLAN.campaign);
  const [picked, setPicked] = useState<number[]>(CHANNELS.slice(0, PLAN.picked).map((_, i) => i));
  const [copied, setCopied] = useState("");

  const toggle = (i: number) =>
    setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i].sort((a, b) => a - b)));

  const links = picked.map((i) => {
    const c = CHANNELS[i];
    const base = new URL(siteUrl);
    // 다른 사이트 주소를 넣어도 내 사이트 안의 경로만 쓴다
    const target = new URL(path.trim() || "/", base);
    const url = new URL(target.pathname.replace(/^\/+/, "/"), base);
    url.searchParams.set("utm_source", c.source);
    url.searchParams.set("utm_medium", c.medium);
    const name = cleanTag(campaign);
    if (name) url.searchParams.set("utm_campaign", name);
    return { label: c.label, href: url.toString() };
  });

  async function copy(href: string) {
    try { await navigator.clipboard.writeText(href); setCopied(href); }
    catch { window.prompt("길게 눌러 복사하세요", href); }
  }

  return (
    <div>
      <div className={s.fields}>
        <label>어디로 보낼까요
          <input value={path} onChange={(e) => setPath(e.target.value)} placeholder="/" />
        </label>
        <label>무슨 일로 알리나요
          <input value={campaign} onChange={(e) => setCampaign(e.target.value)} placeholder="open" />
        </label>
      </div>
      <p className={s.label}>어디에 올릴까요 (여러 개 고를 수 있어요)</p>
      <div className={s.chips}>
        {CHANNELS.map((c, i) => (
          <button key={c.label} type="button" aria-pressed={picked.includes(i)} onClick={() => toggle(i)}>{c.label}</button>
        ))}
      </div>
      <ul className={s.links}>
        {links.map((l) => (
          <li key={l.href}>
            <b>{l.label}</b><code>{l.href}</code>
            <button type="button" onClick={() => copy(l.href)}>{copied === l.href ? "복사했어요" : "복사"}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
