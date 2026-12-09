export const GUEST_PHOTO_MAX = 500;
export const GUEST_PHOTO_MAX_BYTES = 1_000_000;

// 하객 업로드는 로그인 없이 들어오므로 형식·크기·총량을 서버에서 다시 막는다.
export function guestPhotoError(file: { type: string; size: number }, storedCount: number) {
  if (file.type !== "image/jpeg") return "jpg 사진만 올릴 수 있어요.";
  if (file.size > GUEST_PHOTO_MAX_BYTES) return "사진이 너무 커요.";
  if (storedCount >= GUEST_PHOTO_MAX) return "사진을 더 받을 수 없어요. 신랑·신부에게 알려 주세요.";
  return null;
}
