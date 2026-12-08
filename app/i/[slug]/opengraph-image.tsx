import { ImageResponse } from "next/og";
import { shareCard } from "@/lib/invitation/share";
import { getPublishedInvitationBySlug } from "@/server/invitations/public-query";

export const alt = "모바일 청첩장";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fontUrl =
  "https://fonts.gstatic.com/s/notosanskr/v40/PbyxFmXiEBPT4ITbgNA5Cgms3VYcOA-vvnIzzjQ1eLQ.ttf";

let fontData: Promise<ArrayBuffer | null> | null = null;

export default async function OpenGraphImage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = decodeURIComponent((await params).slug).trim();
  const card =
    slug === "sample"
      ? { title: "민수 · 서연", detail: "2026년 10월 24일 · 라비앙 웨딩홀", imageUrl: null }
      : await publishedCard(slug);
  const font = await loadFont();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: card.imageUrl ? "flex-end" : "center",
          background: "#f7f2ed",
          color: card.imageUrl ? "#ffffff" : "#243028",
          padding: "72px",
          position: "relative"
        }}
      >
        {card.imageUrl ? (
          <img
            alt=""
            height={630}
            src={card.imageUrl}
            style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover" }}
            width={1200}
          />
        ) : null}
        {card.imageUrl ? (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              background: "linear-gradient(180deg, rgba(0,0,0,0) 40%, rgba(0,0,0,0.55) 100%)"
            }}
          />
        ) : null}
        <div style={{ fontSize: 28, letterSpacing: 6 }}>WEDDING INVITATION</div>
        <div style={{ marginTop: 28, fontSize: 84, fontWeight: 600 }}>{card.title}</div>
        <div style={{ marginTop: 24, fontSize: 32 }}>{card.detail}</div>
      </div>
    ),
    {
      ...size,
      fonts: font ? [{ name: "Noto Sans KR", data: font, weight: 600, style: "normal" }] : undefined
    }
  );
}

async function publishedCard(slug: string) {
  const invitation = await getPublishedInvitationBySlug(slug);
  if (!invitation) {
    return { title: "청첩장", detail: "링크를 다시 확인해 주세요.", imageUrl: null };
  }
  if (invitation.accessPasswordHash) {
    return { title: "비공개 청첩장", detail: "비밀번호를 받은 분만 볼 수 있어요.", imageUrl: null };
  }

  const card = shareCard({
    groomName: invitation.weddingProject.groomName,
    brideName: invitation.weddingProject.brideName,
    eventDate: invitation.eventDate ?? invitation.weddingProject.weddingDate,
    venueName: invitation.venueName ?? invitation.weddingProject.venueName,
    config: invitation.parsedConfig,
    gallery: invitation.parsedGallery
  });

  // 사진이 지워졌거나 열리지 않으면 글자만 있는 카드로 대신한다.
  const imageOk = card.imageUrl
    ? await fetch(card.imageUrl, { method: "HEAD", signal: AbortSignal.timeout(3000) })
        .then((response) => response.ok)
        .catch(() => false)
    : false;

  return {
    title: `${invitation.weddingProject.groomName} · ${invitation.weddingProject.brideName}`,
    detail: card.description,
    imageUrl: imageOk ? card.imageUrl : null
  };
}

function loadFont() {
  fontData ??= fetch(fontUrl)
    .then((response) => (response.ok ? response.arrayBuffer() : null))
    .catch(() => null);
  return fontData;
}
