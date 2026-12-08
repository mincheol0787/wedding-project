"use client";

import { useEffect, useState } from "react";
import { countdownParts } from "@/lib/invitation/calendar";

export function Countdown({ date }: { date: Date }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  // 서버 렌더와 시각이 달라지지 않게 브라우저에서만 숫자를 채운다.
  if (!now) return <div className="mt-5 h-[60px]" />;
  const parts = countdownParts(date, now);
  if (!parts) return null;

  return (
    <div aria-label="예식까지 남은 시간" className="mx-auto mt-5 grid max-w-xs grid-cols-4 gap-2 text-center" role="timer">
      {[
        [parts.days, "일"],
        [parts.hours, "시간"],
        [parts.minutes, "분"],
        [parts.seconds, "초"]
      ].map(([value, label]) => (
        <div className="rounded-md bg-[#faf6f1] py-2" key={label}>
          <p className="text-xl font-semibold tabular-nums text-ink">{String(value).padStart(2, "0")}</p>
          <p className="text-[11px] text-ink/55">{label}</p>
        </div>
      ))}
    </div>
  );
}
