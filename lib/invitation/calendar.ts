import { kstDateKey, kstDaysUntil } from "@/lib/time";

// 예식 달의 달력(한국시간 기준). 주마다 7칸, 빈칸은 null.
export function weddingCalendarMonth(date: Date) {
  const [year, month, day] = kstDateKey(date).split("-").map(Number);
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const weeks: Array<Array<number | null>> = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return { year, month, day, weeks };
}

export function dDayLabel(target: Date, now: Date = new Date()) {
  const days = kstDaysUntil(target, now);
  return days === 0 ? "D-DAY" : days > 0 ? `D-${days}` : `D+${-days}`;
}

// 예식 다음 날 한국 시간 0시부터 true. 예식 당일 23:59까지는 청첩장 그대로.
export function isAfterWedding(eventDate: Date | null | undefined, now: Date = new Date()) {
  return Boolean(eventDate) && kstDateKey(now) > kstDateKey(eventDate as Date);
}

// 예식 시각까지 남은 일·시·분·초. 지났으면 null.
export function countdownParts(target: Date, now: Date = new Date()) {
  const ms = target.getTime() - now.getTime();
  if (ms <= 0) return null;
  const total = Math.floor(ms / 1000);
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60
  };
}
