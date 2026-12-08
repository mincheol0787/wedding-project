import { createHmac, timingSafeEqual } from "node:crypto";

export const lockCookieName = (invitationId: string) => `inv-lock-${invitationId}`;

// 비밀번호를 바꾸면 해시가 달라져 예전에 연 기기의 쿠키도 자동으로 무효가 된다.
export function lockToken(invitationId: string, passwordHash: string, secret: string) {
  return createHmac("sha256", secret).update(`${invitationId}:${passwordHash}`).digest("hex");
}

export function lockTokenMatches(token: string | undefined, invitationId: string, passwordHash: string, secret: string) {
  if (!token) return false;
  const expected = Buffer.from(lockToken(invitationId, passwordHash, secret));
  const given = Buffer.from(token);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export function lockPasswordError(password: string) {
  if (password.length < 4) return "비밀번호는 4자 이상으로 정해 주세요.";
  if (password.length > 32) return "비밀번호는 32자까지 쓸 수 있습니다.";
  return null;
}
