"use client";

import { useMemo, useState, useTransition } from "react";
import { manageRsvpAction } from "@/app/dashboard/projects/[projectId]/invitation/rsvp-actions";
import { deleteGuestbookEntryAction, toggleGuestbookVisibilityAction } from "@/app/dashboard/projects/[projectId]/invitation/guestbook-actions";

type Attendance = "ATTENDING" | "NOT_ATTENDING" | "UNDECIDED";
type GuestSide = "GROOM" | "BRIDE" | "BOTH" | "UNKNOWN";

export type InvitationResponseCenterData = {
  projectTitle: string;
  invitation: {
    publicSlug: string;
    status: string;
  };
  summary: {
    responseCount: number;
    guestCount: number;
    attendingGuestCount: number;
    notAttendingCount: number;
    undecidedCount: number;
    groomGuestCount: number;
    brideGuestCount: number;
    bothGuestCount: number;
    unknownGuestCount: number;
    guestbookCount: number;
    hiddenGuestbookCount: number;
  };
  visits: {
    total: number;
    recent: Array<{ day: string; count: number }>;
  };
  rsvps: Array<{
    id: string;
    name: string;
    phone: string | null;
    side: GuestSide;
    attendance: Attendance;
    guestCount: number;
    childCount: number;
    mealOption: string | null;
    shuttle: boolean | null;
    message: string | null;
    createdAt: string;
    linkLabel: string | null;
  }>;
  guestbookEntries: Array<{
    id: string;
    name: string;
    message: string;
    isPrivate: boolean;
    isHidden: boolean;
    createdAt: string;
  }>;
};

type InvitationResponseCenterProps = {
  data: InvitationResponseCenterData;
  projectId: string;
};

const attendanceLabel: Record<Attendance, string> = {
  ATTENDING: "참석",
  NOT_ATTENDING: "불참",
  UNDECIDED: "미정"
};

const ALL_LINKS = "__all__";
const DEFAULT_LINK = "기본 링크";

// 링크별 응답 수와 참석 인원(성인+아동). 기본 링크를 맨 앞에 둔다.
function linkSummary(rsvps: InvitationResponseCenterData["rsvps"]) {
  const stats = new Map<string, { label: string; responses: number; attending: number }>();
  stats.set(DEFAULT_LINK, { label: DEFAULT_LINK, responses: 0, attending: 0 });
  for (const rsvp of rsvps) {
    const label = rsvp.linkLabel ?? DEFAULT_LINK;
    const stat = stats.get(label) ?? { label, responses: 0, attending: 0 };
    stat.responses += 1;
    if (rsvp.attendance === "ATTENDING") stat.attending += rsvp.guestCount + rsvp.childCount;
    stats.set(label, stat);
  }
  return [...stats.values()];
}

const sideLabel: Record<GuestSide, string> = {
  GROOM: "신랑측",
  BRIDE: "신부측",
  BOTH: "양측",
  UNKNOWN: "미선택"
};

export function InvitationResponseCenter({ data, projectId }: InvitationResponseCenterProps) {
  const [pending, startTransition] = useTransition();
  const [activeEntryId, setActiveEntryId] = useState<string>();
  const [message, setMessage] = useState<string>();
  const [error, setError] = useState<string>();
  const [linkFilter, setLinkFilter] = useState<string>(ALL_LINKS);
  const linkStats = useMemo(() => linkSummary(data.rsvps), [data.rsvps]);
  const rsvps = useMemo(
    () =>
      linkFilter === ALL_LINKS
        ? data.rsvps
        : data.rsvps.filter((rsvp) => (rsvp.linkLabel ?? DEFAULT_LINK) === linkFilter),
    [data.rsvps, linkFilter]
  );

  const csvRows = useMemo(
    () =>
      rsvps.map((rsvp) => ({
        link: rsvp.linkLabel ?? DEFAULT_LINK,
        name: rsvp.name,
        phone: rsvp.phone ?? "",
        side: sideLabel[rsvp.side],
        attendance: attendanceLabel[rsvp.attendance],
        guestCount: String(rsvp.guestCount),
        childCount: String(rsvp.childCount),
        mealOption: rsvp.mealOption ?? "",
        shuttle: rsvp.shuttle === null ? "" : rsvp.shuttle ? "이용" : "안 함",
        message: rsvp.message ?? "",
        createdAt: formatDate(rsvp.createdAt)
      })),
    [rsvps]
  );

  function handleExportCsv() {
    const rows = [
      ["이름", "연락처", "구분", "참석 여부", "성인", "아동", "식사", "셔틀", "메시지", "응답일", "링크"],
      ...csvRows.map((row) => [
        row.name,
        row.phone,
        row.side,
        row.attendance,
        row.guestCount,
        row.childCount,
        row.mealOption,
        row.shuttle,
        row.message,
        row.createdAt,
        row.link
      ])
    ];
    const csv = rows.map((row) => row.map(escapeCsvCell).join(",")).join("\n");
    const blob = new Blob([`\ufeff${csv}`], {
      type: "text/csv;charset=utf-8"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mcpage-rsvp-${data.invitation.publicSlug}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function toggleEntry(entryId: string, isHidden: boolean) {
    startTransition(async () => {
      setActiveEntryId(entryId);
      setError(undefined);
      setMessage(undefined);

      const formData = new FormData();
      formData.set("entryId", entryId);
      formData.set("isHidden", String(!isHidden));

      const result = await toggleGuestbookVisibilityAction(projectId, formData);

      if (result.error) {
        setError(result.error);
      } else {
        setMessage(result.message);
      }

      setActiveEntryId(undefined);
    });
  }

  const [editingRsvpId, setEditingRsvpId] = useState<string>();

  function submitRsvp(formData: FormData) {
    startTransition(async () => {
      setError(undefined);
      setMessage(undefined);
      const result = await manageRsvpAction(projectId, formData);
      if (result.error) {
        setError(result.error);
      } else {
        setMessage(result.message);
        setEditingRsvpId(undefined);
      }
    });
  }

  function deleteRsvp(rsvpId: string) {
    if (!window.confirm("이 참석 응답을 삭제할까요? 집계에서도 빠집니다.")) {
      return;
    }
    const formData = new FormData();
    formData.set("rsvpId", rsvpId);
    formData.set("intent", "delete");
    submitRsvp(formData);
  }

  function deleteEntry(entryId: string) {
    if (!window.confirm("이 방명록 메시지를 삭제할까요? 되돌릴 수 없습니다.")) {
      return;
    }

    startTransition(async () => {
      setActiveEntryId(entryId);
      setError(undefined);
      setMessage(undefined);

      const formData = new FormData();
      formData.set("entryId", entryId);
      const result = await deleteGuestbookEntryAction(projectId, formData);

      if (result.error) {
        setError(result.error);
      } else {
        setMessage(result.message);
      }

      setActiveEntryId(undefined);
    });
  }

  return (
    <section className="mt-8 rounded-md border border-ink/10 bg-white p-5 shadow-[0_18px_60px_rgba(36,36,36,0.05)] lg:p-7">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">Guest Response</p>
          <h2 className="mt-2 text-2xl font-semibold text-ink">하객 응답 관리</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/60">
            참석 여부와 방명록을 한곳에서 확인하고, 하객 명단은 CSV로 내려받을 수 있어요.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            className="rounded-md border border-ink/15 px-4 py-3 text-sm font-medium text-ink"
            href={`/dashboard/projects/${projectId}/invitation/ledger`}
          >
            하객 장부
          </a>
          <a
            className="rounded-md border border-ink/15 px-4 py-3 text-sm font-medium text-ink"
            href={`/dashboard/projects/${projectId}/invitation/guarantee`}
          >
            보증인원
          </a>
          <a
            className="rounded-md border border-ink/15 px-4 py-3 text-sm font-medium text-ink"
            href={`/dashboard/projects/${projectId}/invitation/photos`}
          >
            하객 사진
          </a>
        <button
            className="rounded-md bg-ink px-4 py-3 text-sm font-medium text-white transition hover:bg-ink/88 disabled:cursor-not-allowed disabled:opacity-45"
            disabled={data.rsvps.length === 0}
            onClick={handleExportCsv}
            type="button"
          >
            참석 명단 CSV 다운로드
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="응답" value={`${data.summary.responseCount}건`} />
        <MetricCard label="참석 예정 인원" value={`${data.summary.attendingGuestCount}명`} />
        <MetricCard label="불참 / 미정" value={`${data.summary.notAttendingCount} / ${data.summary.undecidedCount}`} />
        <MetricCard
          label="방명록"
          value={`${data.summary.guestbookCount}개`}
          sub={data.summary.hiddenGuestbookCount ? `숨김 ${data.summary.hiddenGuestbookCount}개` : "전체 공개"}
        />
      </div>

      <VisitStats visits={data.visits} />
      {shuttleGuests(data.rsvps) ? (
        <p className="mt-3 text-sm text-ink/65">셔틀버스 이용 예정: {shuttleGuests(data.rsvps)}명 (참석 응답의 성인+아동)</p>
      ) : null}

      <div className="mt-5 grid gap-3 rounded-md border border-ink/10 bg-[#f8faf8] p-4 sm:grid-cols-4">
        <MiniStat label="신랑측" value={`${data.summary.groomGuestCount}명`} />
        <MiniStat label="신부측" value={`${data.summary.brideGuestCount}명`} />
        <MiniStat label="양측" value={`${data.summary.bothGuestCount}명`} />
        <MiniStat label="미선택" value={`${data.summary.unknownGuestCount}명`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="min-w-0">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-ink">참석 응답</h3>
            <span className="text-xs text-ink/45">
              {linkFilter === ALL_LINKS ? `전체 ${data.rsvps.length}건` : `${rsvps.length}건 / 전체 ${data.rsvps.length}건`}
            </span>
          </div>
          {linkStats.length > 1 ? (
            <div className="mt-3 grid gap-2">
              <label className="flex items-center gap-2 text-sm text-ink/70">
                링크
                <select
                  className="rounded-md border border-ink/15 px-2 py-1.5 text-sm"
                  onChange={(event) => setLinkFilter(event.target.value)}
                  value={linkFilter}
                >
                  <option value={ALL_LINKS}>전체</option>
                  {linkStats.map((stat) => (
                    <option key={stat.label} value={stat.label}>
                      {stat.label}
                    </option>
                  ))}
                </select>
              </label>
              <ul className="flex flex-wrap gap-2 text-xs text-ink/65">
                {linkStats.map((stat) => (
                  <li className="rounded-md border border-ink/10 bg-[#f8faf8] px-2.5 py-1.5" key={stat.label}>
                    {stat.label}: 응답 {stat.responses}건 · 참석 {stat.attending}명
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="mt-3 overflow-hidden rounded-md border border-ink/10">
            {rsvps.length ? (
              <div className="max-h-[420px] overflow-auto">
                <table className="w-full min-w-[800px] text-left text-sm">
                  <thead className="sticky top-0 bg-[#fbfcfb] text-xs font-semibold uppercase tracking-[0.12em] text-ink/45">
                    <tr>
                      <th className="px-3 py-3">이름</th>
                      <th className="px-3 py-3">구분</th>
                      <th className="px-3 py-3">참석</th>
                      <th className="px-3 py-3">인원</th>
                      <th className="px-3 py-3">요청사항</th>
                      <th className="px-3 py-3">응답일</th>
                      <th className="px-3 py-3">링크</th>
                      <th className="px-3 py-3">관리</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/10">
                    {rsvps.map((rsvp) =>
                      editingRsvpId === rsvp.id ? (
                        <tr className="bg-[#fbfcfb] text-ink/70" key={rsvp.id}>
                          <td className="px-3 py-3 font-medium text-ink">{rsvp.name}</td>
                          <td className="px-3 py-3">
                            <select aria-label="구분" className="rounded border border-ink/15 px-2 py-1" defaultValue={rsvp.side} form={`rsvp-${rsvp.id}`} name="side">
                              {Object.entries(sideLabel).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-3 py-3">
                            <select aria-label="참석" className="rounded border border-ink/15 px-2 py-1" defaultValue={rsvp.attendance} form={`rsvp-${rsvp.id}`} name="attendance">
                              {Object.entries(attendanceLabel).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-3 py-3">
                            <input aria-label="성인 인원" className="w-14 rounded border border-ink/15 px-2 py-1" defaultValue={rsvp.guestCount} form={`rsvp-${rsvp.id}`} max={20} min={0} name="guestCount" type="number" />
                            <input aria-label="아동 인원" className="ml-1 w-14 rounded border border-ink/15 px-2 py-1" defaultValue={rsvp.childCount} form={`rsvp-${rsvp.id}`} max={20} min={0} name="childCount" type="number" />
                          </td>
                          <td className="px-3 py-3 text-xs">{requestText(rsvp)}</td>
                          <td className="px-3 py-3 text-xs text-ink/45">{formatDate(rsvp.createdAt)}</td>
                          <td className="px-3 py-3 text-xs">{rsvp.linkLabel ?? DEFAULT_LINK}</td>
                          <td className="whitespace-nowrap px-3 py-3">
                            <form
                              action={(formData) => submitRsvp(formData)}
                              id={`rsvp-${rsvp.id}`}
                            >
                              <input name="rsvpId" type="hidden" value={rsvp.id} />
                              <button className="rounded border border-sage/40 px-2 py-1 text-xs text-sage" disabled={pending} type="submit">
                                저장
                              </button>
                              <button className="ml-1 px-2 py-1 text-xs text-ink/50" onClick={() => setEditingRsvpId(undefined)} type="button">
                                취소
                              </button>
                            </form>
                          </td>
                        </tr>
                      ) : (
                        <tr className="bg-white text-ink/70" key={rsvp.id}>
                          <td className="px-3 py-3">
                            <p className="font-medium text-ink">{rsvp.name}</p>
                            {rsvp.phone ? <p className="mt-1 text-xs text-ink/45">{rsvp.phone}</p> : null}
                          </td>
                          <td className="px-3 py-3">{sideLabel[rsvp.side]}</td>
                          <td className="px-3 py-3">{attendanceLabel[rsvp.attendance]}</td>
                          <td className="px-3 py-3">
                            성인 {rsvp.guestCount}
                            {rsvp.childCount > 0 ? ` · 아동 ${rsvp.childCount}` : ""}
                          </td>
                          <td className="max-w-[240px] px-3 py-3 text-xs leading-5">
                            {requestText(rsvp)}
                          </td>
                          <td className="px-3 py-3 text-xs text-ink/45">{formatDate(rsvp.createdAt)}</td>
                          <td className="px-3 py-3 text-xs">{rsvp.linkLabel ?? DEFAULT_LINK}</td>
                          <td className="whitespace-nowrap px-3 py-3">
                            <button className="rounded border border-ink/12 px-2 py-1 text-xs" onClick={() => setEditingRsvpId(rsvp.id)} type="button">
                              수정
                            </button>
                            <button
                              className="ml-1 rounded border border-rose/30 px-2 py-1 text-xs text-rose"
                              disabled={pending}
                              onClick={() => deleteRsvp(rsvp.id)}
                              type="button"
                            >
                              삭제
                            </button>
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState text="아직 참석 응답이 없습니다." />
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-ink">방명록 관리</h3>
            <span className="text-xs text-ink/45">전체 {data.guestbookEntries.length}건</span>
          </div>
          <div className="mt-3 grid max-h-[420px] gap-3 overflow-auto rounded-md border border-ink/10 bg-[#fbfcfb] p-3">
            {data.guestbookEntries.length ? (
              data.guestbookEntries.map((entry) => (
                <article className="rounded-md border border-ink/10 bg-white p-4" key={entry.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-ink">{entry.name}</p>
                      <p className="mt-1 text-xs text-ink/45">{formatDate(entry.createdAt)}</p>
                    </div>
                    <div className="flex gap-2">
                      {entry.isPrivate ? <Badge text="비공개" /> : null}
                      {entry.isHidden ? <Badge text="숨김" tone="rose" /> : null}
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-ink/65">{entry.message}</p>
                  <button
                    className="mt-4 rounded-md border border-ink/12 px-3 py-2 text-xs font-medium text-ink transition hover:border-sage/35 hover:bg-sage/5 disabled:opacity-45"
                    disabled={pending && activeEntryId === entry.id}
                    onClick={() => toggleEntry(entry.id, entry.isHidden)}
                    type="button"
                  >
                    {pending && activeEntryId === entry.id
                      ? "처리 중..."
                      : entry.isHidden
                        ? "다시 공개"
                        : "공개 화면에서 숨기기"}
                  </button>
                  <button
                    className="mt-4 ml-2 rounded-md border border-rose/30 px-3 py-2 text-xs font-medium text-rose transition hover:bg-rose/5 disabled:opacity-45"
                    disabled={pending && activeEntryId === entry.id}
                    onClick={() => deleteEntry(entry.id)}
                    type="button"
                  >
                    삭제
                  </button>
                </article>
              ))
            ) : (
              <EmptyState text="아직 방명록 메시지가 없습니다." />
            )}
          </div>
        </div>
      </div>

      {message ? <p className="mt-4 rounded-md bg-sage/10 px-3 py-2 text-sm text-sage">{message}</p> : null}
      {error ? <p className="mt-4 rounded-md bg-rose/10 px-3 py-2 text-sm text-rose">{error}</p> : null}
    </section>
  );
}

function requestText(rsvp: InvitationResponseCenterData["rsvps"][number]) {
  return [rsvp.mealOption, rsvp.shuttle ? "셔틀" : null, rsvp.message].filter(Boolean).join(" · ") || "-";
}

function shuttleGuests(rsvps: InvitationResponseCenterData["rsvps"]) {
  return rsvps
    .filter((rsvp) => rsvp.shuttle && rsvp.attendance === "ATTENDING")
    .reduce((sum, rsvp) => sum + rsvp.guestCount + rsvp.childCount, 0);
}

function VisitStats({ visits }: { visits: InvitationResponseCenterData["visits"] }) {
  const max = Math.max(1, ...visits.recent.map((item) => item.count));
  const week = visits.recent.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="mt-5 grid gap-3 rounded-md border border-ink/10 p-4 sm:grid-cols-[auto_1fr] sm:items-end sm:gap-6">
      <div>
        <p className="text-xs text-ink/50">방문 (기기당 하루 1회)</p>
        <p className="mt-1 text-2xl font-semibold text-ink">누적 {visits.total.toLocaleString("ko-KR")}회</p>
        <p className="text-xs text-ink/50">최근 7일 {week.toLocaleString("ko-KR")}회</p>
      </div>
      <ol aria-label="최근 7일 방문" className="grid h-20 grid-cols-7 items-end gap-1.5">
        {visits.recent.map((item) => (
          <li className="flex h-full flex-col justify-end text-center" key={item.day} title={`${item.day} · ${item.count}회`}>
            <span className="block rounded-sm bg-sage/70" style={{ height: `${Math.max(4, (item.count / max) * 100)}%` }} />
            <span className="mt-1 text-[10px] text-ink/50">{Number(item.day.slice(8))}일</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function MetricCard({ label, sub, value }: { label: string; sub?: string; value: string }) {
  return (
    <div className="rounded-md border border-ink/10 bg-[#fbfcfb] p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink/45">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-ink">{value}</p>
      {sub ? <p className="mt-1 text-xs text-ink/45">{sub}</p> : null}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-ink/45">{label}</p>
      <p className="mt-1 text-sm font-semibold text-ink">{value}</p>
    </div>
  );
}

function Badge({ text, tone = "sage" }: { text: string; tone?: "sage" | "rose" }) {
  return (
    <span
      className={`rounded-md px-2 py-1 text-[11px] font-medium ${
        tone === "rose" ? "bg-rose/10 text-rose" : "bg-sage/10 text-sage"
      }`}
    >
      {text}
    </span>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-md border border-dashed border-ink/15 bg-white p-6 text-sm text-ink/50">{text}</div>;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

function escapeCsvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}
