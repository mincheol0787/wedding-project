"use client";

import { useEffect, useRef, useState } from "react";

// 모바일 브라우저는 자동재생을 막으므로, 하객이 화면을 처음 만질 때 재생을 시작한다.
export function BgmPlayer({ src }: { src: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const userStoppedRef = useRef(false);

  useEffect(() => {
    const start = () => {
      if (!userStoppedRef.current) {
        audioRef.current?.play().then(() => setPlaying(true)).catch(() => {});
      }
    };
    document.addEventListener("pointerdown", start, { once: true });
    return () => document.removeEventListener("pointerdown", start);
  }, []);

  function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      userStoppedRef.current = true;
      audio.pause();
      setPlaying(false);
    } else {
      userStoppedRef.current = false;
      audio.play().then(() => setPlaying(true)).catch(() => {});
    }
  }

  return (
    <>
      <audio loop preload="none" ref={audioRef} src={src} />
      <button
        aria-label={playing ? "배경음악 끄기" : "배경음악 켜기"}
        aria-pressed={playing}
        className="fixed bottom-4 right-4 z-30 rounded-full bg-white/90 px-4 py-2 text-xs font-medium text-ink shadow-md backdrop-blur"
        onClick={toggle}
        onPointerDown={(event) => event.stopPropagation()}
        type="button"
      >
        {playing ? "♪ 음악 끄기" : "♪ 음악 켜기"}
      </button>
    </>
  );
}
