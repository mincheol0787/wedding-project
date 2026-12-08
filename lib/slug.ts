export function createSlug(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const PUBLIC_SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;
const RESERVED_SLUGS = new Set(["sample", "admin", "api", "login", "dashboard"]);

// 공유 링크가 %EB… 로 길어지지 않도록 공개 주소는 영문 소문자·숫자로만 만든다.
export function createPublicSlug() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (byte) => "abcdefghijkmnpqrstuvwxyz23456789"[byte % 32]).join("");
}

export function publicSlugError(slug: string) {
  if (!PUBLIC_SLUG_PATTERN.test(slug)) {
    return "공개 주소는 영문 소문자, 숫자, 하이픈(-)으로 3~40자여야 합니다.";
  }
  if (RESERVED_SLUGS.has(slug)) {
    return "사용할 수 없는 주소입니다.";
  }
  return null;
}
