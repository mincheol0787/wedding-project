// 서비스 기준 시간대. 서버(Vercel)는 UTC로 돌기 때문에 날짜 입력·표시는 모두 이 시간대로 고정한다.
export const SERVICE_TIME_ZONE = "Asia/Seoul";

// 한국은 서머타임이 없어 +09:00 고정 오프셋이 항상 맞다.
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** "2026-10-24T14:00" 같은 datetime-local 값(오프셋 없음)을 한국시간으로 해석한다. */
export function parseKstDateTime(value: string): Date | null {
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
    return null;
  }

  const date = new Date(`${trimmed}+09:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Date를 한국시간 기준 datetime-local 입력값("YYYY-MM-DDTHH:mm")으로 바꾼다. */
export function toKstDateTimeLocal(date: Date | null | undefined) {
  if (!date) {
    return "";
  }

  return new Date(date.getTime() + KST_OFFSET_MS).toISOString().slice(0, 16);
}

/** 한국시간 기준 날짜 키("YYYY-MM-DD"). */
export function kstDateKey(date: Date) {
  return toKstDateTimeLocal(date).slice(0, 10);
}

/** 한국시간 기준 "HH:mm". */
export function kstTimeValue(date: Date) {
  return toKstDateTimeLocal(date).slice(11, 16);
}

/** 한국시간 날짜 기준으로 오늘부터 target까지 며칠 남았는지(지났으면 음수). */
export function kstDaysUntil(target: Date, now: Date = new Date()) {
  const day = (date: Date) => Date.parse(`${kstDateKey(date)}T00:00:00Z`);
  return Math.round((day(target) - day(now)) / 86_400_000);
}
