"use client";

import { useActionState, useState } from "react";
import {
  saveGuaranteeAction,
  type GuaranteeState
} from "@/app/dashboard/projects/[projectId]/invitation/guarantee/actions";
import {
  guaranteeEstimate,
  parseGuaranteeSettings,
  type GuaranteeSettings,
  type RsvpCounts
} from "@/lib/invitation/guarantee";

const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;
const inputClass = "w-full min-w-0 rounded-md border border-ink/12 bg-[#fbfcfb] px-3 py-2.5 text-sm outline-none";

type Props = { projectId: string; counts: RsvpCounts; settings: GuaranteeSettings };

export function GuaranteeCalculator({ projectId, counts, settings }: Props) {
  const [draft, setDraft] = useState<Record<keyof GuaranteeSettings, string>>(() => ({
    mealPrice: settings.mealPrice ? String(settings.mealPrice) : "",
    childMealPrice: settings.childMealPrice ? String(settings.childMealPrice) : "",
    invitedGroom: settings.invitedGroom ? String(settings.invitedGroom) : "",
    invitedBride: settings.invitedBride ? String(settings.invitedBride) : "",
    noReplyRate: String(settings.noReplyRate),
    undecidedRate: String(settings.undecidedRate),
    guarantee: settings.guarantee ? String(settings.guarantee) : "",
    deadline: settings.deadline
  }));
  const [state, formAction, pending] = useActionState(
    (prev: GuaranteeState, formData: FormData) => saveGuaranteeAction(projectId, prev, formData),
    {}
  );

  const current = parseGuaranteeSettings(
    Object.fromEntries(Object.entries(draft).map(([key, value]) => [key, value.replace(/,/g, "") || undefined]))
  );
  const estimate = guaranteeEstimate(counts, current);
  const set = (key: keyof GuaranteeSettings) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setDraft((prev) => ({ ...prev, [key]: event.target.value }));

  const field = (key: keyof GuaranteeSettings, label: string, suffix: string, type = "text") => (
    <label className="grid gap-1 text-sm font-medium text-ink">
      {label}
      <span className="flex items-center gap-2">
        <input
          className={inputClass}
          inputMode={type === "text" ? "numeric" : undefined}
          name={key}
          onChange={set(key)}
          type={type}
          value={draft[key]}
        />
        {suffix ? <span className="shrink-0 text-ink/55">{suffix}</span> : null}
      </span>
    </label>
  );

  return (
    <div className="grid gap-5">
      <section className="grid gap-3 sm:grid-cols-3">
        {(
          [
            ["최소", estimate.min, "참석 확정만"],
            ["예상", estimate.expected, "아래 참석률로 계산"],
            ["최대", estimate.max, "미정·미응답이 모두 올 때"]
          ] as const
        ).map(([label, value, note]) => (
          <div
            className={`rounded-md border p-4 ${label === "예상" ? "border-ink/30 bg-white" : "border-ink/10 bg-white"}`}
            key={label}
          >
            <p className="text-xs text-ink/55">
              {label} · {note}
            </p>
            <p className="mt-1 text-2xl font-semibold text-ink">{value.people}명</p>
            <p className="text-sm text-ink/62">식대 {won(value.cost)}</p>
          </div>
        ))}
      </section>

      <p className="rounded-md border border-ink/10 bg-white px-4 py-3 text-sm text-ink" role="status">
        {estimate.guarantee
          ? `보증인원 ${estimate.guarantee.people}명 · 식대 ${won(estimate.guarantee.cost)} · ${
              estimate.guarantee.diff === 0
                ? "예상 인원과 같음"
                : `예상보다 ${Math.abs(estimate.guarantee.diff)}명 ${estimate.guarantee.diff > 0 ? "많음" : "적음"}`
            }`
          : "보증인원을 넣으면 그 식대와 예상 인원과의 차이를 보여 드려요."}
      </p>

      <form action={formAction} className="grid gap-4 rounded-md border border-ink/10 bg-white p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          {field("mealPrice", "1인 식대", "원")}
          {field("childMealPrice", "아동 식대 (선택)", "원")}
          {field("invitedGroom", "초대 예정 인원 · 신랑측", "명")}
          {field("invitedBride", "초대 예정 인원 · 신부측", "명")}
          {field("noReplyRate", "미응답자 참석률", "%")}
          {field("undecidedRate", "'미정' 응답자 참석률", "%")}
          {field("guarantee", "보증인원", "명")}
          {field("deadline", "보증인원 확정 마감일", "", "date")}
        </div>
        <p className="text-xs leading-5 text-ink/55">
          마감일을 저장하면 일정판에 &quot;보증인원 확정 마감&quot;과 7일 전 &quot;보증인원 최종 확인&quot;이 생깁니다. 날짜를 바꾸면
          함께 옮겨지고, 비우면 함께 지워집니다.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button className="rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60" disabled={pending} type="submit">
            저장
          </button>
          {state.error ? <span className="text-sm text-rose" role="alert">{state.error}</span> : null}
          {state.message ? <span className="text-sm text-sage">{state.message}</span> : null}
        </div>
      </form>

      <details className="rounded-md border border-ink/10 bg-white px-5 py-4 text-sm leading-6 text-ink/70">
        <summary className="cursor-pointer font-medium text-ink">계산 방법</summary>
        <p className="mt-3">
          예상 = 참석 확정 {counts.attendingAdults + counts.attendingChildren}명 + 미정 {counts.undecidedPeople}명 ×{" "}
          {current.undecidedRate}% + 미응답 {estimate.noReply}명 × {current.noReplyRate}%
        </p>
        <p className="mt-2">
          미응답은 초대 예정 인원({current.invitedGroom + current.invitedBride}명)에서 응답한 사람 수(
          {counts.respondedPeople}명, 불참 포함)를 뺀 값이에요. 아동 식대를 넣으면 참석 확정 아동(
          {counts.attendingChildren}명)만 아동 식대로 계산하고, 나머지는 1인 식대로 계산해요. 참석률 기본값(미응답
          60%, 미정 50%)은 통계 근거가 없는 가정이니 상황에 맞게 바꿔 주세요.
        </p>
      </details>
    </div>
  );
}
