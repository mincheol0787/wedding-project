export const GALLERY_MAX = 12;
export const GALLERY_SRC_MAX = 450_000;

const gallerySrcPattern = /^(https:\/\/|data:image\/(jpeg|jpg|png|webp);base64,)/i;

export function assertGallery(items: Array<{ src: string }>) {
  if (items.length > GALLERY_MAX) {
    return { error: `사진은 ${GALLERY_MAX}장까지 올릴 수 있습니다.` };
  }

  for (const item of items) {
    if (!gallerySrcPattern.test(item.src) || item.src.length > GALLERY_SRC_MAX) {
      return {
        error: "사진이 너무 크거나 형식이 아닙니다. 사진을 다시 올려 주세요."
      };
    }
  }

  return { ok: true as const };
}

export function cleanBgmUrl(value: string) {
  const url = value.trim();

  if (!url) {
    return { url: "" };
  }

  if (!/^https:\/\/\S{1,480}$/.test(url)) {
    return { error: "배경음악은 https 주소만 넣을 수 있습니다." };
  }

  return { url };
}

export type InvitationSaveIntent = "save" | "publish" | "unpublish";
type PublishState = { status: "DRAFT" | "PUBLISHED" | "UNPUBLISHED" | "ARCHIVED"; publishedAt: Date | null };

// 저장은 공개 상태를 건드리지 않는다. 공개 중단은 별도 intent로만 일어난다.
export function nextPublishState(current: PublishState, intent: InvitationSaveIntent, now = new Date()): PublishState {
  if (intent === "publish") {
    return { status: "PUBLISHED", publishedAt: current.publishedAt ?? now };
  }

  if (intent === "unpublish") {
    return { status: current.status === "PUBLISHED" ? "UNPUBLISHED" : current.status, publishedAt: current.publishedAt };
  }

  return current;
}
