import { SERVICE_TIME_ZONE } from "@/lib/time";
import type { InvitationConfig, InvitationGalleryItem } from "@/lib/invitation/types";

type ShareSource = {
  groomName: string;
  brideName: string;
  eventDate?: Date | null;
  venueName?: string | null;
  config: Pick<InvitationConfig, "share" | "galleryOptions">;
  gallery: InvitationGalleryItem[];
};

// 카톡 공유 카드와 링크 미리보기(OG)가 같은 값을 쓰도록 한곳에서 만든다.
export function shareCard(source: ShareSource) {
  const dateLabel = source.eventDate
    ? new Intl.DateTimeFormat("ko-KR", { dateStyle: "long", timeStyle: "short", timeZone: SERVICE_TIME_ZONE }).format(
        source.eventDate
      )
    : "";
  const { share, galleryOptions } = source.config;
  const photo =
    [share.imageId, galleryOptions.mainImageId]
      .map((id) => source.gallery.find((item) => id && item.id === id))
      .find(Boolean) ?? source.gallery[0];

  return {
    title: share.title.trim() || `${source.groomName} · ${source.brideName} 결혼식`,
    description: share.description.trim() || [dateLabel, source.venueName].filter(Boolean).join(" · "),
    // 카카오와 링크 미리보기는 외부에서 받을 수 있는 https 사진만 쓸 수 있다.
    imageUrl: photo?.src.startsWith("https://") ? photo.src : null
  };
}
