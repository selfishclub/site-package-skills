"use client";
import { useEffect } from "react";

// data-track="이름"이 붙은 버튼과 링크를 누르면 한 줄 남긴다
export default function ClickTracker() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-track]") : null;
      if (!el?.dataset.track) return;
      let from = {};
      try { from = JSON.parse(sessionStorage.getItem("inflow_from") ?? "{}"); } catch {}
      fetch("/api/inflow/click", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...from, label: el.dataset.track, path: window.location.pathname }),
        keepalive: true, // 다른 사이트로 넘어가는 버튼이어도 끝까지 보낸다
      }).catch(() => {});
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
