"use client";

import { useEffect } from "react";

// 기기당 하루 한 번 방문을 센다. 날짜는 한국 기준.
export function VisitBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
    const key = `visit:${slug}:${day}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {
      // 사생활 보호 모드 등 저장소를 못 쓰면 그냥 센다.
    }
    fetch(`/i/${encodeURIComponent(slug)}/visit`, { method: "POST", keepalive: true }).catch(() => {});
  }, [slug]);

  return null;
}
