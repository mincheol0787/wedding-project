"use client";

import { useEffect, useState } from "react";

// 청첩장을 열고 잠시 뒤 참석 응답을 부탁하는 하단 안내. 한 번 닫으면 이 기기에서 다시 띄우지 않는다.
export function RsvpPopup({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false);
  const key = `rsvp-popup:${slug}`;

  useEffect(() => {
    if (localStorage.getItem(key)) return;
    const timer = setTimeout(() => setOpen(true), 1500);
    return () => clearTimeout(timer);
  }, [key]);

  function close() {
    localStorage.setItem(key, "1");
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div aria-labelledby="rsvp-popup-title" aria-modal="false" className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3" role="dialog">
      <div className="mx-auto max-w-md rounded-md border border-ink/10 bg-white p-5 shadow-[0_-10px_40px_rgba(36,36,36,0.15)]">
        <p className="text-base font-semibold text-ink" id="rsvp-popup-title">참석 여부를 알려 주세요</p>
        <p className="mt-2 text-sm leading-6 text-ink/62">식사와 자리 준비를 위해 미리 알려 주시면 큰 도움이 됩니다.</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button className="rounded-md border border-ink/15 px-4 py-3 text-sm text-ink" onClick={close} type="button">
            나중에
          </button>
          <button
            className="rounded-md bg-ink px-4 py-3 text-sm font-semibold text-white"
            onClick={() => {
              close();
              document.getElementById("section-rsvp")?.scrollIntoView({ behavior: "smooth" });
            }}
            type="button"
          >
            응답하기
          </button>
        </div>
      </div>
    </div>
  );
}
