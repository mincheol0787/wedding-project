import { randomBytes } from "node:crypto";

export function createInviteToken() {
  return randomBytes(18).toString("base64url");
}

// 로그인 후 돌아갈 주소는 우리 사이트 안의 경로만 허용한다(외부 주소로 보내는 피싱 방지).
export function safeCallbackUrl(value: unknown, fallback = "/dashboard") {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  return value;
}
