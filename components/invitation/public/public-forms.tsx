"use client";

import { useActionState, useEffect, useState } from "react";
import {
  manageGuestbookEntryAction,
  submitGuestbookAction,
  submitRsvpAction,
  unlockInvitationAction,
  type PublicFormState
} from "@/app/i/[slug]/actions";

const initialState: PublicFormState = {};

export function RsvpForm({
  slug,
  lockedSide,
  askShuttle = false
}: {
  slug: string;
  lockedSide?: "GROOM" | "BRIDE" | "BOTH";
  askShuttle?: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    submitRsvpAction.bind(null, slug),
    initialState
  );

  return (
    <form action={formAction} className="grid gap-3">
      <input className="rounded-md border border-ink/15 px-3 py-3" name="name" placeholder="이름" required />
      <input className="rounded-md border border-ink/15 px-3 py-3" name="phone" placeholder="연락처" />
      <div className={lockedSide ? "grid gap-2" : "grid grid-cols-2 gap-2"}>
        {lockedSide ? (
          <input name="side" type="hidden" value={lockedSide} />
        ) : (
          <select className="rounded-md border border-ink/15 px-3 py-3" defaultValue="UNKNOWN" name="side">
            <option value="GROOM">신랑측</option>
            <option value="BRIDE">신부측</option>
            <option value="BOTH">양측 모두</option>
            <option value="UNKNOWN">선택 안 함</option>
          </select>
        )}
        <select className="rounded-md border border-ink/15 px-3 py-3" defaultValue="ATTENDING" name="attendance">
          <option value="ATTENDING">참석</option>
          <option value="NOT_ATTENDING">불참</option>
          <option value="UNDECIDED">미정</option>
        </select>
      </div>
      <label className="grid gap-1 text-xs text-ink/55">
        성인
        <input
          className="rounded-md border border-ink/15 px-3 py-3 text-sm text-ink"
          defaultValue={1}
          max={20}
          min={0}
          name="guestCount"
          type="number"
        />
      </label>
      <label className="grid gap-1 text-xs text-ink/55">
        아동
        <input
          className="rounded-md border border-ink/15 px-3 py-3 text-sm text-ink"
          defaultValue={0}
          max={20}
          min={0}
          name="childCount"
          type="number"
        />
      </label>
      <select className="rounded-md border border-ink/15 px-3 py-3" defaultValue="미정" name="mealOption">
        <option value="식사">식사함</option>
        <option value="식사 안 함">식사 안 함</option>
        <option value="미정">식사 미정</option>
      </select>
      {askShuttle ? (
        <select aria-label="셔틀버스 이용" className="rounded-md border border-ink/15 px-3 py-3" defaultValue="" name="shuttle">
          <option value="">셔틀버스 이용 여부</option>
          <option value="yes">셔틀버스 이용</option>
          <option value="no">셔틀버스 이용 안 함</option>
        </select>
      ) : null}
      <textarea
        className="min-h-24 rounded-md border border-ink/15 px-3 py-3"
        name="message"
        placeholder="전하고 싶은 말을 남겨 주세요"
      />
      <label className="flex items-start gap-2 text-xs leading-5 text-ink/60">
        <input className="mt-1" name="privacyConsent" required type="checkbox" />
        참석 여부 확인을 위한 개인정보 이용에 동의합니다.
      </label>
      {state.error ? <p className="text-sm text-rose">{state.error}</p> : null}
      {state.message ? <p className="text-sm text-sage">{state.message}</p> : null}
      <button
        className="rounded-md bg-ink px-4 py-3 text-sm font-medium text-white disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "제출 중..." : "참석 여부 보내기"}
      </button>
    </form>
  );
}

export function UnlockForm({ slug }: { slug: string }) {
  const [state, formAction, pending] = useActionState(unlockInvitationAction.bind(null, slug), initialState);

  // 화면 갱신만으로는 탭 제목(메타데이터)이 '비공개 청첩장'에 머물러, 연 뒤에는 새로 불러온다.
  useEffect(() => {
    if (state.message) window.location.reload();
  }, [state.message]);

  return (
    <form action={formAction} className="grid gap-3">
      <input
        aria-label="비밀번호"
        autoComplete="off"
        className="rounded-md border border-ink/15 px-3 py-3"
        name="password"
        placeholder="비밀번호"
        required
        type="password"
      />
      {state.error ? <p className="text-sm text-rose">{state.error}</p> : null}
      <button className="rounded-md bg-ink px-4 py-3 text-sm font-medium text-white disabled:opacity-60" disabled={pending} type="submit">
        {pending ? "확인 중..." : "청첩장 열기"}
      </button>
    </form>
  );
}

export function GuestbookForm({ slug }: { slug: string }) {
  const [state, formAction, pending] = useActionState(
    submitGuestbookAction.bind(null, slug),
    initialState
  );

  return (
    <form action={formAction} className="grid gap-3">
      <input className="rounded-md border border-ink/15 px-3 py-3" name="name" placeholder="이름" required />
      <textarea
        className="min-h-24 rounded-md border border-ink/15 px-3 py-3"
        name="message"
        placeholder="축하 메시지를 남겨 주세요"
        required
      />
      <input
        autoComplete="new-password"
        className="rounded-md border border-ink/15 px-3 py-3"
        minLength={4}
        name="password"
        placeholder="비밀번호 (4자 이상, 수정·삭제할 때 필요)"
        required
        type="password"
      />
      <label className="flex items-center gap-2 text-xs text-ink/60">
        <input name="isPrivate" type="checkbox" />
        비공개 메시지로 남기기
      </label>
      {state.error ? <p className="text-sm text-rose">{state.error}</p> : null}
      {state.message ? <p className="text-sm text-sage">{state.message}</p> : null}
      <button
        className="rounded-md bg-sage px-4 py-3 text-sm font-medium text-white disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "남기는 중..." : "방명록 작성"}
      </button>
    </form>
  );
}

export function GuestbookEntryManager({
  entryId,
  isPrivate,
  message,
  slug
}: {
  entryId: string;
  isPrivate: boolean;
  message: string;
  slug: string;
}) {
  const [open, setOpen] = useState(false);
  // 제출 후 폼이 초기화돼도 비밀번호가 틀렸을 때 고친 글이 사라지지 않게 상태로 둔다.
  const [draft, setDraft] = useState(message);
  const [state, formAction, pending] = useActionState(manageGuestbookEntryAction.bind(null, slug), initialState);

  if (!open) {
    return (
      <button className="mt-2 text-xs text-ink/45 underline-offset-4 hover:underline" onClick={() => setOpen(true)} type="button">
        수정·삭제
      </button>
    );
  }

  return (
    <form action={formAction} className="mt-3 grid gap-2">
      <input name="entryId" type="hidden" value={entryId} />
      <textarea
        className="min-h-20 rounded-md border border-ink/15 bg-white px-3 py-2 text-sm"
        name="message"
        onChange={(event) => setDraft(event.target.value)}
        placeholder={isPrivate ? "수정할 비공개 메시지를 입력해 주세요" : "수정할 메시지"}
        value={draft}
      />
      <input
        autoComplete="current-password"
        className="rounded-md border border-ink/15 bg-white px-3 py-2 text-sm"
        name="password"
        placeholder="작성할 때 입력한 비밀번호"
        required
        type="password"
      />
      {state.error ? <p className="text-sm text-rose">{state.error}</p> : null}
      {state.message ? <p className="text-sm text-sage">{state.message}</p> : null}
      <div className="flex gap-2">
        <button
          className="rounded-md bg-sage px-3 py-2 text-xs font-medium text-white disabled:opacity-60"
          disabled={pending}
          name="intent"
          type="submit"
          value="edit"
        >
          수정
        </button>
        <button
          className="rounded-md border border-rose/40 px-3 py-2 text-xs font-medium text-rose disabled:opacity-60"
          disabled={pending}
          name="intent"
          onClick={(event) => {
            if (!window.confirm("이 방명록 글을 삭제할까요?")) event.preventDefault();
          }}
          type="submit"
          value="delete"
        >
          삭제
        </button>
        <button className="px-2 py-2 text-xs text-ink/50" onClick={() => setOpen(false)} type="button">
          닫기
        </button>
      </div>
    </form>
  );
}
