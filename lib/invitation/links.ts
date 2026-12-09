export function directionLinks(input: {
  name: string;
  lat?: number | null;
  lng?: number | null;
  address?: string | null;
}) {
  const label = encodeURIComponent(input.name);
  const query = encodeURIComponent([input.name, input.address].filter(Boolean).join(" "));
  const hasCoords = typeof input.lat === "number" && typeof input.lng === "number";

  // 좌표가 없으면 주소 검색 링크로 대신한다. 티맵 길안내는 좌표가 있어야 열린다.
  return {
    kakao: hasCoords
      ? `https://map.kakao.com/link/to/${label},${input.lat},${input.lng}`
      : `https://map.kakao.com/link/search/${query}`,
    naver: `https://map.naver.com/p/search/${query}`,
    tmap: hasCoords ? `https://tmap.life/route?goalname=${label}&goalx=${input.lng}&goaly=${input.lat}` : null
  };
}

export function googleCalendarUrl(input: {
  title: string;
  start: Date;
  location?: string | null;
  details?: string | null;
}) {
  const start = calendarStamp(input.start);
  const end = calendarStamp(new Date(input.start.getTime() + 2 * 60 * 60 * 1000));
  const url = new URL("https://calendar.google.com/calendar/render");
  url.searchParams.set("action", "TEMPLATE");
  url.searchParams.set("text", input.title);
  url.searchParams.set("dates", `${start}/${end}`);
  if (input.location) {
    url.searchParams.set("location", input.location);
  }
  if (input.details) {
    url.searchParams.set("details", input.details);
  }
  return url.toString();
}

export function calendarStamp(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function icsEvent(input: {
  uid: string;
  title: string;
  start: Date;
  location?: string | null;
  details?: string | null;
}) {
  const end = new Date(input.start.getTime() + 2 * 60 * 60 * 1000);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MC Page//Wedding//KO",
    "BEGIN:VEVENT",
    `UID:${input.uid}@mcpage`,
    `DTSTAMP:${calendarStamp(new Date())}`,
    `DTSTART:${calendarStamp(input.start)}`,
    `DTEND:${calendarStamp(end)}`,
    `SUMMARY:${escapeIcs(input.title)}`,
    `LOCATION:${escapeIcs(input.location ?? "")}`,
    `DESCRIPTION:${escapeIcs(input.details ?? "")}`,
    "END:VEVENT",
    "END:VCALENDAR"
  ];
  return lines.join("\r\n");
}

function escapeIcs(value: string) {
  return value.replaceAll("\\", "\\\\").replaceAll("\n", "\\n").replaceAll(",", "\\,").replaceAll(";", "\\;");
}
