"use client";

import { useState, useTransition } from "react";
import { deleteGuestPhotoAction } from "@/app/dashboard/projects/[projectId]/invitation/photos/actions";

type GuestPhotoItem = { id: string; url: string; guestName: string | null; createdAt: string };

export function GuestPhotoGrid({ projectId, photos }: { projectId: string; photos: GuestPhotoItem[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  if (!photos.length) {
    return <p className="rounded-md border border-ink/10 bg-white p-5 text-sm text-ink/60">아직 받은 사진이 없어요.</p>;
  }

  return (
    <section className="grid gap-3">
      {error ? <p className="text-sm text-rose" role="alert">{error}</p> : null}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {photos.map((photo) => (
          <li className="overflow-hidden rounded-md border border-ink/10 bg-white" key={photo.id}>
            <a href={photo.url} rel="noreferrer" target="_blank">
              {/* eslint-disable-next-line @next/next/no-img-element -- 하객 사진은 크기가 제각각이라 원본 비율로 보인다 */}
              <img alt={`${photo.guestName ?? "하객"}님이 보낸 사진`} className="aspect-square w-full object-cover" loading="lazy" src={photo.url} />
            </a>
            <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
              <span className="min-w-0 truncate text-ink/70">
                {photo.guestName ?? "이름 없음"} ·{" "}
                {new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "numeric", minute: "2-digit" }).format(
                  new Date(photo.createdAt)
                )}
              </span>
              <button
                className="shrink-0 text-rose"
                disabled={pending}
                onClick={() => {
                  if (!window.confirm("이 사진을 지울까요? 되돌릴 수 없어요.")) return;
                  startTransition(async () => setError((await deleteGuestPhotoAction(projectId, photo.id)).error));
                }}
                type="button"
              >
                삭제
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
