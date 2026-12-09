"use client";

import { useState } from "react";
import { compressImageFile } from "@/lib/invitation/compress-image";

export function GuestPhotoUpload({ slug }: { slug: string }) {
  const [guestName, setGuestName] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(0);
  const [status, setStatus] = useState<string>();

  async function handleFiles(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    setStatus(undefined);
    let ok = 0;
    let lastError: string | undefined;
    for (const [index, file] of files.entries()) {
      setStatus(`${index + 1} / ${files.length}장 올리는 중…`);
      try {
        const data = await compressImageFile(file, 1280);
        const body = new FormData();
        body.set("file", new File([await (await fetch(data)).blob()], "photo.jpg", { type: "image/jpeg" }));
        body.set("guestName", guestName);
        const response = await fetch(`/i/${encodeURIComponent(slug)}/photos/upload`, { method: "POST", body });
        if (response.ok) ok += 1;
        else lastError = ((await response.json().catch(() => ({}))) as { error?: string }).error;
      } catch (error) {
        lastError = error instanceof Error ? error.message : undefined;
      }
    }
    setSent((current) => current + ok);
    setStatus(
      ok === files.length
        ? `${ok}장을 보냈어요. 고맙습니다!`
        : `${files.length}장 중 ${ok}장을 보냈어요. ${lastError ?? "잠시 후 다시 시도해 주세요."}`
    );
    setBusy(false);
  }

  return (
    <div className="mt-6 grid gap-4 text-left">
      <label className="grid gap-2 text-sm font-medium text-ink">
        이름 (선택)
        <input
          className="rounded-md border border-ink/15 px-3 py-3 text-base outline-none focus:border-rose"
          maxLength={20}
          onChange={(event) => setGuestName(event.target.value)}
          placeholder="누가 보냈는지 남겨 주세요"
          value={guestName}
        />
      </label>
      <label
        className={`flex cursor-pointer items-center justify-center rounded-md px-4 py-4 text-base font-medium text-white ${
          busy ? "bg-ink/50" : "bg-ink"
        }`}
      >
        {busy ? "올리는 중…" : "사진 고르기"}
        <input
          accept="image/*"
          className="sr-only"
          disabled={busy}
          multiple
          onChange={(event) => {
            // 입력값을 비우면 FileList도 비므로 먼저 배열로 옮긴다.
            void handleFiles(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
          type="file"
        />
      </label>
      {status ? (
        <p className="text-center text-sm text-ink/70" role="status">
          {status}
        </p>
      ) : null}
      {sent > 0 && !busy ? <p className="text-center text-xs text-ink/50">지금까지 {sent}장을 보냈어요.</p> : null}
    </div>
  );
}
