export const GALLERY_MAX = 60;
export const BGM_MAX_BYTES = 10 * 1024 * 1024;
export const GALLERY_SRC_MAX = 450_000;

const gallerySrcPattern = /^(https:\/\/|data:image\/(jpeg|jpg|png|webp);base64,)/i;

export function assertGallery(items: Array<{ src: string; thumbSrc?: string }>) {
  if (items.length > GALLERY_MAX) {
    return { error: `사진은 ${GALLERY_MAX}장까지 올릴 수 있습니다.` };
  }

  for (const item of items) {
    if ([item.src, item.thumbSrc ?? item.src].some((src) => !gallerySrcPattern.test(src) || src.length > GALLERY_SRC_MAX)) {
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

export function isUploadedPhotoUrl(src?: string) {
  return Boolean(src && /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i.test(src));
}

// 저장 후 갤러리에서 빠진 업로드 사진 주소. data: 사진은 DB 안에 있어 지울 파일이 없다.
export function removedUploadUrls(
  before: Array<{ src: string; thumbSrc?: string }>,
  after: Array<{ src: string; thumbSrc?: string }>
) {
  const kept = new Set(after.flatMap((item) => [item.src, item.thumbSrc]));
  return before.flatMap((item) => [item.src, item.thumbSrc]).filter(
    (src): src is string => isUploadedPhotoUrl(src) && !kept.has(src)
  );
}
