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

export const GUESTBOOK_PASSWORD_MIN = 4;

export function guestbookPasswordError(password: string) {
  if (password.length < GUESTBOOK_PASSWORD_MIN) {
    return `비밀번호를 ${GUESTBOOK_PASSWORD_MIN}자 이상 입력해 주세요.`;
  }
  if (password.length > 64) {
    return "비밀번호는 64자까지 입력할 수 있습니다.";
  }
  return null;
}
