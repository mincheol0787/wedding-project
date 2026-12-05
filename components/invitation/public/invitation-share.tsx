"use client";

import { useState } from "react";

export function InvitationShare({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }

    await navigator.clipboard.writeText(url);
    setCopied(true);
  }

  return (
    <button
      className="w-full rounded-md bg-ink px-4 py-3 text-sm font-medium text-white"
      onClick={share}
      type="button"
    >
      {copied ? "링크를 복사했습니다" : "청첩장 보내기"}
    </button>
  );
}
