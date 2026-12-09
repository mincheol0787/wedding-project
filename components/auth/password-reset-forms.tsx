"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordResetAction, resetPasswordAction, type ResetState } from "@/app/(auth)/login/reset/actions";

const inputClass = "rounded-md border border-ink/15 px-3 py-2 outline-none focus:border-rose";
const buttonClass = "mt-2 w-full rounded-md bg-ink px-4 py-3 text-sm font-medium text-white disabled:opacity-60";

export function PasswordResetRequestForm() {
  const [state, formAction, pending] = useActionState(requestPasswordResetAction, {} as ResetState);
  return (
    <form action={formAction} className="grid gap-4">
      <label className="grid gap-2 text-sm font-medium text-ink">
        가입한 이메일
        <input className={inputClass} name="email" required type="email" />
      </label>
      <button className={buttonClass} disabled={pending} type="submit">
        {pending ? "보내는 중..." : "재설정 링크 받기"}
      </button>
      {state.error ? <p className="text-sm text-rose" role="alert">{state.error}</p> : null}
      {state.message ? <p className="text-sm text-sage" role="status">{state.message}</p> : null}
    </form>
  );
}

export function PasswordResetForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(resetPasswordAction.bind(null, token), {} as ResetState);
  if (state.done) {
    return (
      <div className="grid gap-4">
        <p className="text-sm text-sage" role="status">{state.message}</p>
        <Link className={`${buttonClass} text-center`} href="/login">로그인하러 가기</Link>
      </div>
    );
  }
  return (
    <form action={formAction} className="grid gap-4">
      <label className="grid gap-2 text-sm font-medium text-ink">
        새 비밀번호
        <input className={inputClass} minLength={8} name="password" placeholder="8자 이상" required type="password" />
      </label>
      <label className="grid gap-2 text-sm font-medium text-ink">
        새 비밀번호 확인
        <input className={inputClass} minLength={8} name="passwordConfirm" required type="password" />
      </label>
      <button className={buttonClass} disabled={pending} type="submit">
        {pending ? "바꾸는 중..." : "비밀번호 바꾸기"}
      </button>
      {state.error ? <p className="text-sm text-rose" role="alert">{state.error}</p> : null}
    </form>
  );
}
