// 사진이 없으면 첫 화면 배경이 크림색이라, 밝은 글자색(기본 #fff0d0 등)은 보이지 않는다. 그럴 때만 진한 색으로 바꾼다.
export function readableHeroColor(color: string, hasCover: boolean, fallback: string) {
  if (hasCover) return color;
  const hex = /^#([0-9a-f]{6})$/i.exec(color.trim())?.[1];
  if (!hex) return color;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.75 ? fallback : color;
}
