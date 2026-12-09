"use server";

import { z } from "zod";
import { requestPasswordReset, resetPassword } from "@/server/auth/password-reset";

export type ResetState = { error?: string; message?: string; done?: boolean };

export async function requestPasswordResetAction(_: ResetState, formData: FormData): Promise<ResetState> {
  const email = z.string().trim().email().safeParse(formData.get("email"));
  if (!email.success) return { error: "이메일 형식이 올바르지 않습니다." };

  await requestPasswordReset(email.data);
  return { message: "가입된 이메일이면 재설정 링크를 보냈어요. 메일함(스팸함 포함)을 확인해 주세요." };
}

export async function resetPasswordAction(token: string, _: ResetState, formData: FormData): Promise<ResetState> {
  const password = formData.get("password")?.toString() ?? "";
  if (password.length < 8) return { error: "비밀번호는 8자 이상이어야 합니다." };
  if (password !== formData.get("passwordConfirm")) return { error: "두 비밀번호가 다릅니다." };

  const ok = await resetPassword(token, password);
  return ok ? { done: true, message: "새 비밀번호로 바꿨어요. 이제 로그인해 주세요." } : { error: "링크가 만료됐어요. 다시 요청해 주세요." };
}
