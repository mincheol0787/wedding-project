"use client";

import { useState } from "react";

const KAKAO_SDK_URL = "https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js";

type KakaoSdk = {
  isInitialized: () => boolean;
  init: (key: string) => void;
  Share: { sendDefault: (template: Record<string, unknown>) => void };
};

declare global {
  interface Window {
    Kakao?: KakaoSdk;
  }
}

let sdkPromise: Promise<KakaoSdk> | null = null;

function loadKakao(appKey: string) {
  sdkPromise ??= new Promise<KakaoSdk>((resolve, reject) => {
    const ready = () => {
      const kakao = window.Kakao;
      if (!kakao) {
        reject(new Error("kakao sdk missing"));
        return;
      }
      if (!kakao.isInitialized()) kakao.init(appKey);
      resolve(kakao);
    };
    if (window.Kakao) {
      ready();
      return;
    }
    const script = document.createElement("script");
    script.src = KAKAO_SDK_URL;
    script.async = true;
    script.onload = ready;
    script.onerror = () => {
      sdkPromise = null;
      reject(new Error("kakao sdk load failed"));
    };
    document.head.appendChild(script);
  });
  return sdkPromise;
}

export function InvitationShare({ title, description }: { title: string; description: string }) {
  const [copied, setCopied] = useState(false);
  const [kakaoError, setKakaoError] = useState(false);
  const appKey = process.env.NEXT_PUBLIC_KAKAO_JAVASCRIPT_KEY ?? "";

  async function shareKakao() {
    setKakaoError(false);
    try {
      const kakao = await loadKakao(appKey);
      const url = window.location.href;
      const link = { mobileWebUrl: url, webUrl: url };
      // 링크를 직접 붙였을 때와 같은 미리보기가 나오도록 OG 이미지를 그대로 쓴다.
      const imageUrl = document.querySelector<HTMLMetaElement>('meta[property="og:image"]')?.content;
      kakao.Share.sendDefault({
        objectType: "feed",
        content: { title, description, imageUrl, link },
        buttons: [{ title: "청첩장 보기", link }]
      });
    } catch {
      setKakaoError(true);
    }
  }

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
    <div className="grid gap-2">
      {appKey ? (
        <button
          className="w-full rounded-md bg-[#FEE500] px-4 py-3 text-sm font-medium text-[#191919]"
          onClick={shareKakao}
          type="button"
        >
          카카오톡으로 보내기
        </button>
      ) : null}
      {kakaoError ? <p className="text-center text-xs text-rose">카카오톡을 열지 못했습니다. 아래 버튼으로 링크를 보내 주세요.</p> : null}
      <button
        className="w-full rounded-md bg-ink px-4 py-3 text-sm font-medium text-white"
        onClick={share}
        type="button"
      >
        {copied ? "링크를 복사했습니다" : "링크 공유하기"}
      </button>
    </div>
  );
}
