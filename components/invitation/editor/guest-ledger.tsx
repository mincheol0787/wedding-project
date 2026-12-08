"use client";

import { useActionState, useMemo, useState } from "react";
import {
  importLedgerCsvAction,
  saveLedgerEntryAction,
  type LedgerState
} from "@/app/dashboard/projects/[projectId]/invitation/ledger/actions";
import { ledgerMethods, ledgerSummary } from "@/lib/invitation/ledger";
import { guestSideLabels, guestSides, type GuestSideValue } from "@/lib/invitation/share-links";

export type LedgerEntryItem = {
  id: string;
  name: string;
  phone: string | null;
  side: GuestSideValue;
  relation: string | null;
  amount: number | null;
  method: string | null;
  attended: boolean | null;
  thanked: boolean;
  memo: string | null;
  duplicateSuspect: boolean;
  rsvp: { attendance: string; guestCount: number; childCount: number } | null;
};

const inputClass = "w-full min-w-0 rounded-md border border-ink/12 bg-white px-3 py-2 text-sm outline-none";
const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;
const attendanceLabel: Record<string, string> = { ATTENDING: "참석", NOT_ATTENDING: "불참", UNDECIDED: "미정" };

export function GuestLedger({
  projectId,
  entries,
  thanksUrl
}: {
  projectId: string;
  entries: LedgerEntryItem[];
  thanksUrl: string;
}) {
  const [copied, setCopied] = useState(false);
  const [sideFilter, setSideFilter] = useState<GuestSideValue | "ALL">("ALL");
  const [onlyUnthanked, setOnlyUnthanked] = useState(false);
  const summary = useMemo(() => ledgerSummary(entries), [entries]);
  const visible = entries.filter(
    (entry) => (sideFilter === "ALL" || entry.side === sideFilter) && (!onlyUnthanked || !entry.thanked)
  );

  function downloadCsv() {
    const rows = [
      ["이름", "측", "금액", "연락처", "메모", "관계", "받은 방법", "실제 참석", "감사 연락"],
      ...entries.map((entry) => [
        entry.name,
        guestSideLabels[entry.side],
        entry.amount === null ? "" : String(entry.amount),
        entry.phone ?? "",
        entry.memo ?? "",
        entry.relation ?? "",
        entry.method ? ledgerMethods[entry.method as keyof typeof ledgerMethods] ?? "" : "",
        entry.attended === null ? "" : entry.attended ? "참석" : "불참",
        entry.thanked ? "완료" : ""
      ])
    ];
    const csv = rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "mcpage-guest-ledger.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid gap-5">
      <section className="grid gap-3 sm:grid-cols-3">
        <Stat label="하객" value={`${summary.count}명`} />
        <Stat label="축의금 합계" value={won(summary.total)} />
        <Stat label="감사 연락 완료" value={`${summary.thanked} / ${summary.count}`} />
        <div className="grid grid-cols-2 gap-2 rounded-md border border-ink/10 bg-[#f8faf8] p-3 text-sm sm:col-span-3 sm:grid-cols-4">
          {guestSides.map((side) => (
            <p key={side}>
              <span className="text-ink/55">{guestSideLabels[side]}</span>{" "}
              <span className="font-semibold text-ink">{summary.sides[side].count}명</span>
              <span className="block text-xs text-ink/55">{won(summary.sides[side].amount)}</span>
            </p>
          ))}
        </div>
      </section>

      <section className="grid gap-3 rounded-md border border-ink/10 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          <AddEntry projectId={projectId} />
          <CsvUpload projectId={projectId} />
          <button className="rounded-md border border-ink/15 px-3 py-2 text-sm" onClick={downloadCsv} type="button">
            CSV 내려받기
          </button>
          <button
            className="rounded-md border border-ink/15 px-3 py-2 text-sm"
            onClick={async () => {
              await navigator.clipboard.writeText(thanksUrl);
              setCopied(true);
            }}
            title="예식 다음 날부터 이 주소가 감사 페이지로 보입니다"
            type="button"
          >
            {copied ? "복사했습니다" : "감사 페이지 주소 복사"}
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-2">
            측
            <select
              className="rounded-md border border-ink/15 px-2 py-1.5"
              onChange={(event) => setSideFilter(event.target.value as GuestSideValue | "ALL")}
              value={sideFilter}
            >
              <option value="ALL">전체</option>
              {guestSides.map((side) => (
                <option key={side} value={side}>
                  {guestSideLabels[side]}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input checked={onlyUnthanked} onChange={(event) => setOnlyUnthanked(event.target.checked)} type="checkbox" />
            감사 연락 안 한 하객만
          </label>
          <span className="text-ink/50">{visible.length}명 표시</span>
        </div>
      </section>

      {visible.length ? (
        <ul className="grid gap-3 lg:grid-cols-2">
          {visible.map((entry) => (
            <li key={entry.id}>
              <EntryCard entry={entry} projectId={projectId} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-md border border-dashed border-ink/15 px-4 py-8 text-center text-sm text-ink/55">
          {entries.length ? "조건에 맞는 하객이 없습니다." : "아직 장부가 비어 있습니다. 참석 응답이 들어오면 자동으로 채워집니다."}
        </p>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-ink/10 bg-white p-4">
      <p className="text-xs text-ink/55">{label}</p>
      <p className="mt-1 text-xl font-semibold text-ink">{value}</p>
    </div>
  );
}

function useLedgerAction(projectId: string, onDone?: () => void) {
  return useActionState(async (prev: LedgerState, formData: FormData) => {
    const result = await saveLedgerEntryAction(projectId, prev, formData);
    if (!result.error) onDone?.();
    return result;
  }, {});
}

function EntryFields({ entry }: { entry?: LedgerEntryItem }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <input aria-label="이름" className={inputClass} defaultValue={entry?.name} name="name" placeholder="이름" required />
      <select aria-label="측" className={inputClass} defaultValue={entry?.side ?? "UNKNOWN"} name="side">
        {guestSides.map((side) => (
          <option key={side} value={side}>
            {guestSideLabels[side]}
          </option>
        ))}
      </select>
      <input
        aria-label="축의금"
        className={inputClass}
        defaultValue={entry?.amount?.toLocaleString("ko-KR") ?? ""}
        inputMode="numeric"
        name="amount"
        placeholder="축의금(원)"
      />
      <select aria-label="받은 방법" className={inputClass} defaultValue={entry?.method ?? ""} name="method">
        <option value="">받은 방법</option>
        {Object.entries(ledgerMethods).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <input aria-label="관계" className={inputClass} defaultValue={entry?.relation ?? ""} name="relation" placeholder="관계 (회사, 대학 등)" />
      <select
        aria-label="실제 참석"
        className={inputClass}
        defaultValue={entry?.attended === null || entry?.attended === undefined ? "" : entry.attended ? "yes" : "no"}
        name="attended"
      >
        <option value="">실제 참석 모름</option>
        <option value="yes">참석함</option>
        <option value="no">안 옴</option>
      </select>
      <input aria-label="연락처" className={inputClass} defaultValue={entry?.phone ?? ""} name="phone" placeholder="연락처" />
      <input aria-label="메모" className={inputClass} defaultValue={entry?.memo ?? ""} name="memo" placeholder="메모" />
      <label className="col-span-2 flex items-center gap-2 text-sm text-ink">
        <input defaultChecked={entry?.thanked} name="thanked" type="checkbox" />
        감사 연락 완료
      </label>
    </div>
  );
}

function EntryCard({ projectId, entry }: { projectId: string; entry: LedgerEntryItem }) {
  const [state, formAction, pending] = useLedgerAction(projectId);

  return (
    <form action={formAction} className="grid gap-3 rounded-md border border-ink/10 bg-white p-4 text-sm">
      <input name="entryId" type="hidden" value={entry.id} />
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {entry.rsvp ? (
          <span className="rounded bg-[#f1f5f1] px-2 py-1 text-sage">
            응답: {attendanceLabel[entry.rsvp.attendance] ?? ""} 성인 {entry.rsvp.guestCount}
            {entry.rsvp.childCount ? ` · 아동 ${entry.rsvp.childCount}` : ""}
          </span>
        ) : (
          <span className="rounded bg-[#f5f5f5] px-2 py-1 text-ink/55">직접 추가</span>
        )}
        {entry.duplicateSuspect ? <span className="rounded bg-rose/10 px-2 py-1 text-rose">중복 의심</span> : null}
      </div>
      <EntryFields entry={entry} />
      <div className="flex flex-wrap items-center gap-2">
        <button className="rounded-md bg-ink px-3 py-2 text-white disabled:opacity-60" disabled={pending} name="intent" type="submit" value="save">
          저장
        </button>
        <button
          className="rounded-md border border-rose/30 px-3 py-2 text-rose"
          disabled={pending}
          name="intent"
          onClick={(event) => {
            if (!window.confirm(`${entry.name} 님을 장부에서 지울까요?`)) event.preventDefault();
          }}
          type="submit"
          value="delete"
        >
          지우기
        </button>
        {state.error ? <span className="text-rose" role="alert">{state.error}</span> : null}
        {state.message ? <span className="text-sage" role="status">{state.message}</span> : null}
      </div>
    </form>
  );
}

function AddEntry({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useLedgerAction(projectId, () => setOpen(false));

  if (!open) {
    return (
      <>
        <button className="rounded-md bg-ink px-3 py-2 text-sm text-white" onClick={() => setOpen(true)} type="button">
          하객 추가
        </button>
        {state.message ? <span className="text-sm text-sage" role="status">{state.message}</span> : null}
      </>
    );
  }

  return (
    <form action={formAction} className="grid w-full gap-3 rounded-md border border-ink/10 bg-[#fbfcfb] p-4 text-sm">
      <EntryFields />
      <div className="flex gap-2">
        <button className="rounded-md bg-ink px-3 py-2 text-white disabled:opacity-60" disabled={pending} type="submit">
          추가
        </button>
        <button className="rounded-md border border-ink/15 px-3 py-2" onClick={() => setOpen(false)} type="button">
          취소
        </button>
        {state.error ? <span className="text-rose" role="alert">{state.error}</span> : null}
      </div>
    </form>
  );
}

function CsvUpload({ projectId }: { projectId: string }) {
  const [state, formAction, pending] = useActionState(importLedgerCsvAction.bind(null, projectId), {});

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2 text-sm">
      <label className="cursor-pointer rounded-md border border-ink/15 px-3 py-2">
        {pending ? "올리는 중…" : "CSV 올리기"}
        <input
          accept=".csv,text/csv"
          className="sr-only"
          name="file"
          onChange={(event) => event.target.form?.requestSubmit()}
          type="file"
        />
      </label>
      <span className="text-xs text-ink/50">열: 이름, 측, 금액, 연락처, 메모</span>
      {state.error ? <span className="text-rose" role="alert">{state.error}</span> : null}
      {state.message ? <span className="text-sage" role="status">{state.message}</span> : null}
    </form>
  );
}
