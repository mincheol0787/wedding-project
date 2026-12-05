import { ImageResponse } from "next/og";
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
      ? { title: "민수 · 서연", detail: "2026년 10월 24일 · 라비앙 웨딩홀" }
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
          justifyContent: "center",
          background: "#f7f2ed",
          color: "#243028",
          padding: "72px"
        }}
      >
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
    return { title: "청첩장", detail: "링크를 다시 확인해 주세요." };
  }

  const when = invitation.eventDate ?? invitation.weddingProject.weddingDate;
  const dateLabel = when
    ? new Intl.DateTimeFormat("ko-KR", {
        dateStyle: "long",
        timeStyle: "short",
        timeZone: "Asia/Seoul"
      }).format(when)
    : "";
  const venue = invitation.venueName ?? invitation.weddingProject.venueName ?? "";

  return {
    title: `${invitation.weddingProject.groomName} · ${invitation.weddingProject.brideName}`,
    detail: [dateLabel, venue].filter(Boolean).join(" · ")
  };
}

function loadFont() {
  fontData ??= fetch(fontUrl)
    .then((response) => (response.ok ? response.arrayBuffer() : null))
    .catch(() => null);
  return fontData;
}
