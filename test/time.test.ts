import assert from "node:assert/strict";
import test from "node:test";
import { kstDateKey, kstDaysUntil, kstTimeValue, parseKstDateTime, toKstDateTimeLocal } from "../lib/time";

// 이 파일은 서버 시간대와 상관없이 같은 결과가 나와야 한다(TZ=UTC로 돌려 Vercel과 같은 조건을 확인).

test("datetime-local input is read as Korea time, not server time", () => {
  assert.equal(parseKstDateTime("2026-10-24T14:00")?.toISOString(), "2026-10-24T05:00:00.000Z");
  assert.equal(parseKstDateTime("2026-10-24T00:30")?.toISOString(), "2026-10-23T15:30:00.000Z");
  assert.equal(parseKstDateTime(""), null);
  assert.equal(parseKstDateTime("2026-10-24"), null);
  assert.equal(parseKstDateTime("2026-13-40T99:00"), null);
});

test("saved time goes back into the editor unchanged", () => {
  const saved = parseKstDateTime("2026-10-24T14:00")!;
  assert.equal(toKstDateTimeLocal(saved), "2026-10-24T14:00");
  assert.equal(kstTimeValue(saved), "14:00");
  assert.equal(toKstDateTimeLocal(null), "");
});

test("an early-morning Korean date stays on the Korean day", () => {
  assert.equal(kstDateKey(parseKstDateTime("2026-10-24T07:00")!), "2026-10-24");
});

test("D-day counts Korean calendar days", () => {
  const now = new Date("2026-10-23T15:30:00Z"); // 10월 24일 00:30 KST
  assert.equal(kstDaysUntil(parseKstDateTime("2026-10-24T23:00")!, now), 0);
  assert.equal(kstDaysUntil(parseKstDateTime("2026-10-25T09:00")!, now), 1);
  assert.equal(kstDaysUntil(parseKstDateTime("2026-10-23T09:00")!, now), -1);
});

test("public invitation date reads in Korea time", () => {
  const label = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    timeStyle: "short"
  }).format(parseKstDateTime("2026-10-24T14:00")!);
  assert.equal(label, "오후 2:00");
});
