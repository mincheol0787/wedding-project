import { createHash } from "node:crypto";

export function phoneDigits(value?: string | null) {
  return (value ?? "").replace(/\D/g, "");
}

export function sameGuestPhone(left?: string | null, right?: string | null) {
  const a = phoneDigits(left);
  const b = phoneDigits(right);
  return a.length >= 9 && a === b;
}

export function clientKey(ip: string) {
  return createHash("sha256").update(ip).digest("hex").slice(0, 24);
}
