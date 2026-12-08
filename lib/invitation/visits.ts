import { kstDateKey } from "@/lib/time";

// 오늘 포함 최근 n일(한국 날짜)의 방문 수. 기록이 없는 날은 0.
export function recentVisits(rows: Array<{ day: string; count: number }>, now: Date = new Date(), days = 7) {
  const byDay = new Map(rows.map((row) => [row.day, row.count]));
  return Array.from({ length: days }, (_, i) => {
    const day = kstDateKey(new Date(now.getTime() - (days - 1 - i) * 86400000));
    return { day, count: byDay.get(day) ?? 0 };
  });
}
