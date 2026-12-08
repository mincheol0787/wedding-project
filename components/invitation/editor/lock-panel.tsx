"use client";

import { useActionState } from "react";
import { saveInvitationLockAction, type LockState } from "@/app/dashboard/projects/[projectId]/invitation/lock-actions";

export function LockPanel({ projectId, locked }: { projectId: string; locked: boolean }) {
  const [state, formAction, pending] = useActionState(saveInvitationLockAction.bind(null, projectId), {} as LockState);

  return (
    <section className="mt-8 grid gap-4 rounded-md border border-ink/10 bg-white p-5 shadow-[0_18px_60px_rgba(36,36,36,0.05)] lg:p-7">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">Lock</p>
        <h2 className="mt-2 text-2xl font-semibold text-ink">청첩장 잠금</h2>
        <p className="mt-2 text-sm leading-6 text-ink/60">
          비밀번호를 정하면 링크를 받은 사람도 비밀번호를 넣어야 청첩장을 볼 수 있어요. 카톡 미리보기에는 이름·사진 대신
          &quot;비공개 청첩장&quot;이 보입니다. 추가 공유 링크에도 같이 적용돼요.
        </p>
        <p className="mt-2 text-sm font-medium text-ink">지금: {locked ? "잠김" : "잠금 없음"}</p>
      </div>
      <form action={formAction} className="flex flex-col gap-2 sm:flex-row">
        <input
          aria-label="잠금 비밀번호"
          autoComplete="new-password"
          className="min-w-0 flex-1 rounded-md border border-ink/12 bg-[#fbfcfb] px-3 py-2.5 text-sm outline-none"
          maxLength={32}
          name="password"
          placeholder={locked ? "새 비밀번호로 바꾸기 (4자 이상)" : "비밀번호 (4자 이상)"}
          type="password"
        />
        <button
          className="rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
          disabled={pending}
          name="intent"
          type="submit"
          value="lock"
        >
          {locked ? "비밀번호 바꾸기" : "잠그기"}
        </button>
        {locked ? (
          <button
            className="rounded-md border border-ink/15 px-4 py-2.5 text-sm font-medium text-ink disabled:opacity-60"
            disabled={pending}
            formNoValidate
            name="intent"
            type="submit"
            value="unlock"
          >
            잠금 풀기
          </button>
        ) : null}
      </form>
      {state.error ? <p className="text-sm text-rose">{state.error}</p> : null}
      {state.message ? <p className="text-sm text-sage">{state.message}</p> : null}
    </section>
  );
}
