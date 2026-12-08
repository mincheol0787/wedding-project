"use client";

import { useActionState, useState } from "react";
import {
  saveShareLinkAction,
  type ShareLinkState
} from "@/app/dashboard/projects/[projectId]/invitation/share-link-actions";
import {
  SHARE_LINK_MAX,
  guestSideLabels,
  guestSides,
  type GuestSideValue,
  type ShareLinkOverrides
} from "@/lib/invitation/share-links";

export type ShareLinkItem = {
  id: string;
  label: string;
  side: GuestSideValue;
  slug: string;
  enabled: boolean;
  overrides: ShareLinkOverrides;
  rsvpCount: number;
};

type Props = {
  projectId: string;
  baseUrl: string;
  isPublished: boolean;
  links: ShareLinkItem[];
  photos: Array<{ id: string; label: string }>;
};

const inputClass = "w-full min-w-0 rounded-md border border-ink/12 bg-[#fbfcfb] px-3 py-2.5 text-sm outline-none";

export function ShareLinksPanel({ projectId, baseUrl, isPublished, links, photos }: Props) {
  const [adding, setAdding] = useState(false);

  return (
    <section
      className="mt-8 grid min-w-0 gap-4 rounded-md border border-ink/10 bg-white p-5 [&>*]:min-w-0 shadow-[0_18px_60px_rgba(36,36,36,0.05)] sm:p-6"
      id="share-links"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">Share links</p>
        <h2 className="mt-2 text-2xl font-semibold text-ink">공유 링크</h2>
        <p className="mt-2 text-sm leading-6 text-ink/62">
          신랑측·신부측·혼주용처럼 주소를 나눠 보내세요. 내용은 기본 청첩장을 따르고, 아래에서 고른 항목만 다르게
          보입니다. 응답과 방명록은 한곳에 모이고, 측을 정한 링크로 들어온 응답은 그 측으로 자동 분류됩니다.
        </p>
        {!isPublished ? (
          <p className="mt-2 text-sm text-rose">청첩장을 공개해야 링크도 열립니다.</p>
        ) : null}
      </div>

      <ul className="grid gap-3">
        {links.map((link) => (
          <li key={link.id}>
            <ShareLinkForm baseUrl={baseUrl} link={link} photos={photos} projectId={projectId} />
          </li>
        ))}
      </ul>

      {links.length < SHARE_LINK_MAX ? (
        adding ? (
          <ShareLinkForm baseUrl={baseUrl} onDone={() => setAdding(false)} photos={photos} projectId={projectId} />
        ) : (
          <button
            className="w-fit rounded-md border border-ink/15 px-4 py-2.5 text-sm font-medium text-ink"
            onClick={() => setAdding(true)}
            type="button"
          >
            링크 추가 ({links.length}/{SHARE_LINK_MAX})
          </button>
        )
      ) : (
        <p className="text-sm text-ink/55">추가 링크는 {SHARE_LINK_MAX}개까지 만들 수 있습니다.</p>
      )}
    </section>
  );
}

function ShareLinkForm({
  projectId,
  baseUrl,
  link,
  photos,
  onDone
}: {
  projectId: string;
  baseUrl: string;
  link?: ShareLinkItem;
  photos: Props["photos"];
  onDone?: () => void;
}) {
  const [state, formAction, pending] = useActionState(
    async (prev: ShareLinkState, formData: FormData) => {
      const result = await saveShareLinkAction(projectId, prev, formData);
      if (!result.error) onDone?.();
      return result;
    },
    {}
  );
  const [copied, setCopied] = useState(false);
  const url = link ? `${baseUrl}/i/${link.slug}` : "";
  const o = link?.overrides;

  return (
    <details className="rounded-md border border-ink/10 bg-[#fbfcfb]" open={!link}>
      <summary className="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm">
        <span className="font-semibold text-ink">{link?.label ?? "새 링크"}</span>
        {link ? (
          <>
            <span className="text-ink/55">{guestSideLabels[link.side]}</span>
            <span className="text-ink/55">응답 {link.rsvpCount}건</span>
            {!link.enabled ? <span className="text-rose">꺼짐</span> : null}
            <span className="w-full break-all text-xs text-ink/45">/i/{link.slug}</span>
          </>
        ) : null}
      </summary>

      <form action={formAction} className="grid gap-3 border-t border-ink/10 px-4 py-4 text-sm">
        {link ? <input name="linkId" type="hidden" value={link.id} /> : null}
        {link ? (
          <div className="flex flex-wrap gap-2">
            <button
              className="rounded-md border border-ink/15 px-3 py-2 text-xs font-medium"
              onClick={async () => {
                await navigator.clipboard.writeText(url);
                setCopied(true);
              }}
              type="button"
            >
              {copied ? "복사했습니다" : "주소 복사"}
            </button>
            <a className="rounded-md border border-ink/15 px-3 py-2 text-xs font-medium" href={url} rel="noreferrer" target="_blank">
              열어 보기
            </a>
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 font-medium text-ink">
            링크 이름 (관리용)
            <input className={inputClass} defaultValue={link?.label} maxLength={40} name="label" placeholder="예: 신부 혼주용" required />
          </label>
          <label className="grid gap-1 font-medium text-ink">
            측 (응답 자동 분류)
            <select className={inputClass} defaultValue={link?.side ?? "UNKNOWN"} name="side">
              {guestSides.map((side) => (
                <option key={side} value={side}>
                  {side === "UNKNOWN" ? "정하지 않음 (하객이 선택)" : guestSideLabels[side]}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 font-medium text-ink sm:col-span-2">
            주소
            <span className="flex items-center rounded-md border border-ink/12 bg-[#fbfcfb] px-3">
              <span className="text-ink/45">/i/</span>
              <input
                className="min-w-0 flex-1 bg-transparent py-2.5 outline-none"
                defaultValue={link?.slug}
                name="slug"
                placeholder="비우면 자동으로 만듭니다"
              />
            </span>
          </label>
          <label className="grid gap-1 font-medium text-ink">
            이름 순서
            <select className={inputClass} defaultValue={o?.nameOrder ?? "groomFirst"} name="nameOrder">
              <option value="groomFirst">신랑 먼저</option>
              <option value="brideFirst">신부 먼저</option>
            </select>
          </label>
          <label className="grid gap-1 font-medium text-ink">
            보여 줄 계좌
            <select className={inputClass} defaultValue={o?.accounts ?? "all"} name="accounts">
              <option value="all">전체</option>
              <option value="side">이 측 계좌만</option>
            </select>
            <span className="text-xs font-normal text-ink/50">계좌 이름표에 &apos;신랑&apos;·&apos;신부&apos;가 들어간 계좌를 고릅니다.</span>
          </label>
          <label className="grid gap-1 font-medium text-ink">
            대표 사진
            <select className={inputClass} defaultValue={o?.coverImageId ?? ""} name="coverImageId">
              <option value="">기본 청첩장과 같게</option>
              {photos.map((photo) => (
                <option key={photo.id} value={photo.id}>
                  {photo.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 self-end py-2.5 font-medium text-ink">
            <input defaultChecked={o?.emphasizeParents} name="emphasizeParents" type="checkbox" />
            혼주 이름 강조 (혼주용)
          </label>
          <label className="grid gap-1 font-medium text-ink sm:col-span-2">
            인사말 (비우면 기본 인사말)
            <textarea className={`${inputClass} min-h-24`} defaultValue={o?.greeting} maxLength={1000} name="greeting" />
          </label>
          <label className="grid gap-1 font-medium text-ink">
            카톡 공유 제목
            <input className={inputClass} defaultValue={o?.shareTitle} maxLength={200} name="shareTitle" placeholder="비우면 기본 제목" />
          </label>
          <label className="grid gap-1 font-medium text-ink">
            카톡 공유 설명
            <input className={inputClass} defaultValue={o?.shareDescription} maxLength={300} name="shareDescription" placeholder="비우면 기본 설명" />
          </label>
          {link ? (
            <label className="flex items-center gap-2 font-medium text-ink">
              <input defaultChecked={link.enabled} name="enabled" type="checkbox" />
              링크 켜기 (끄면 이 주소만 열리지 않습니다)
            </label>
          ) : null}
        </div>

        {state.error ? <p className="text-rose" role="alert">{state.error}</p> : null}
        {state.message ? <p className="text-sage" role="status">{state.message}</p> : null}

        <div className="flex flex-wrap gap-2">
          <button
            className="rounded-md bg-ink px-4 py-2.5 font-medium text-white disabled:opacity-60"
            disabled={pending}
            name="intent"
            type="submit"
            value="save"
          >
            {link ? "링크 저장" : "링크 만들기"}
          </button>
          {link ? (
            <button
              className="rounded-md border border-rose/40 px-4 py-2.5 font-medium text-rose"
              disabled={pending}
              name="intent"
              onClick={(event) => {
                if (!window.confirm("이 링크를 지울까요? 이 주소는 더 열리지 않고, 받은 응답은 남습니다.")) {
                  event.preventDefault();
                }
              }}
              type="submit"
              value="delete"
            >
              링크 지우기
            </button>
          ) : (
            <button className="rounded-md border border-ink/15 px-4 py-2.5" onClick={onDone} type="button">
              취소
            </button>
          )}
        </div>
      </form>
    </details>
  );
}
