"use client";
import { useEffect } from "react";

const KEY = "inflow";
const FROM = "inflow_from"; // 버튼 누름과 신청에 「어디서 온 손님인지」를 이어 준다

// 한 번 들어올 때 한 줄만 남긴다. 같은 탭에서 다른 UTM 링크로 다시 들어오면 새로 센다.
export default function VisitTracker() {
  useEffect(() => {
    const { pathname, search } = window.location;
    if (/^\/admin(\/|$)/.test(pathname)) return;

    const q = new URLSearchParams(search);
    const tag = (name: string) => q.get(`utm_${name}`) ?? "";
    const tags = { source: tag("source"), medium: tag("medium"), campaign: tag("campaign"), content: tag("content") };
    const now = tags.source ? JSON.stringify(tags) : "";
    try {
      const before = sessionStorage.getItem(KEY);
      if (before !== null && (!now || before === now)) return;
      sessionStorage.setItem(KEY, now);
      sessionStorage.setItem(FROM, JSON.stringify({ referrer: document.referrer.slice(0, 500), ...tags }));
    } catch {
      // 저장이 막힌 브라우저에서는 그냥 한 번 보낸다
    }
    fetch("/api/inflow/visit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ path: pathname, referrer: document.referrer.slice(0, 500), ...tags }),
      keepalive: true,
    }).catch(() => {}); // 기록에 실패해도 사이트는 그대로 쓸 수 있다
  }, []);
  return null;
}
