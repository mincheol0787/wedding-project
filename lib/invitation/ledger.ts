import type { GuestSideValue } from "@/lib/invitation/share-links";

export const ledgerMethods = { CASH: "현금", TRANSFER: "계좌", OTHER: "기타" } as const;
export type LedgerMethod = keyof typeof ledgerMethods;

export type LedgerSummaryInput = { side: GuestSideValue; amount: number | null; thanked: boolean };

export function ledgerSummary(entries: LedgerSummaryInput[]) {
  const sides: Record<GuestSideValue, { count: number; amount: number }> = {
    GROOM: { count: 0, amount: 0 },
    BRIDE: { count: 0, amount: 0 },
    BOTH: { count: 0, amount: 0 },
    UNKNOWN: { count: 0, amount: 0 }
  };
  let total = 0;
  let thanked = 0;
  for (const entry of entries) {
    sides[entry.side].count += 1;
    sides[entry.side].amount += entry.amount ?? 0;
    total += entry.amount ?? 0;
    if (entry.thanked) thanked += 1;
  }
  return { count: entries.length, total, thanked, sides };
}
