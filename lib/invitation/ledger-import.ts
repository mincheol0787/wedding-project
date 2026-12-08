import { sameGuestPhone } from "@/lib/invitation/guest";
import type { GuestSideValue } from "@/lib/invitation/share-links";

export const LEDGER_IMPORT_MAX = 1000;

export type LedgerCsvRow = {
  name: string;
  side: GuestSideValue;
  amount: number | null;
  phone: string | null;
  memo: string | null;
};

// 열 순서: 이름, 측, 금액, 연락처, 메모. 첫 줄이 '이름'으로 시작하면 머리글로 보고 건너뛴다.
export function parseLedgerCsv(text: string): { rows: LedgerCsvRow[]; error?: string } {
  const lines = splitCsv(text.replace(/^﻿/, "")).filter((cells) => cells.some((cell) => cell.trim()));
  if (lines[0]?.[0]?.trim() === "이름") lines.shift();
  if (lines.length > LEDGER_IMPORT_MAX) {
    return { rows: [], error: `한 번에 ${LEDGER_IMPORT_MAX}줄까지 올릴 수 있습니다.` };
  }

  const rows: LedgerCsvRow[] = [];
  for (const [index, cells] of lines.entries()) {
    const [name = "", side = "", amount = "", phone = "", memo = ""] = cells.map((cell) => cell.trim());
    if (!name) return { rows: [], error: `${index + 1}번째 줄에 이름이 없습니다.` };
    const digits = amount.replace(/[^\d]/g, "");
    rows.push({
      name: name.slice(0, 40),
      side: parseSide(side),
      amount: digits ? Math.min(Number(digits), 100_000_000) : null,
      phone: phone.slice(0, 30) || null,
      memo: memo.slice(0, 200) || null
    });
  }
  return { rows };
}

function parseSide(value: string): GuestSideValue {
  if (value.includes("양")) return "BOTH";
  if (value.includes("신랑")) return "GROOM";
  if (value.includes("신부")) return "BRIDE";
  return "UNKNOWN";
}

// 전화번호가 같으면 기존 줄에 합치고, 이름만 같으면 새 줄로 넣되 중복 의심으로 표시한다.
export function planLedgerImport(
  existing: Array<{ id: string; name: string; phone: string | null }>,
  rows: LedgerCsvRow[]
) {
  const updates: Array<{ id: string; row: LedgerCsvRow }> = [];
  const creates: Array<{ row: LedgerCsvRow; duplicateSuspect: boolean }> = [];
  const known: Array<{ id?: string; createIndex?: number; name: string; phone: string | null }> = [...existing];

  for (const row of rows) {
    const byPhone = row.phone ? known.find((entry) => sameGuestPhone(entry.phone, row.phone)) : undefined;
    if (byPhone?.id) {
      updates.push({ id: byPhone.id, row });
    } else if (byPhone?.createIndex !== undefined) {
      creates[byPhone.createIndex].row = row;
    } else {
      creates.push({ row, duplicateSuspect: known.some((entry) => entry.name === row.name) });
      known.push({ createIndex: creates.length - 1, name: row.name, phone: row.phone });
    }
  }
  return { updates, creates };
}

function splitCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  row.push(cell);
  rows.push(row);
  return rows;
}
