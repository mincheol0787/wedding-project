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
