import assert from "node:assert/strict";
import test from "node:test";
import { sameGuestPhone } from "../lib/invitation/guest";
import { calendarStamp, directionLinks, googleCalendarUrl } from "../lib/invitation/links";
import { assertGallery, cleanBgmUrl } from "../lib/invitation/publish";

test("gallery accepts a small jpeg and rejects a huge payload", () => {
  assert.equal(assertGallery([{ src: "data:image/jpeg;base64,aaaa" }]).ok, true);
  assert.equal("error" in assertGallery([{ src: `data:image/jpeg;base64,${"a".repeat(500_000)}` }]), true);
  assert.equal("error" in assertGallery([{ src: "data:image/svg+xml;base64,aaaa" }]), true);
});

test("background music stays on https", () => {
  assert.deepEqual(cleanBgmUrl("  https://cdn.example.com/a.mp3  "), {
    url: "https://cdn.example.com/a.mp3"
  });
  assert.equal("error" in cleanBgmUrl("http://cdn.example.com/a.mp3"), true);
});

test("the same phone with different spacing is one guest", () => {
  assert.equal(sameGuestPhone("010-1234-5678", "01012345678"), true);
  assert.equal(sameGuestPhone("1234", "1234"), false);
});

test("direction and calendar links keep the venue coordinates", () => {
  const links = directionLinks({
    name: "라비앙",
    lat: 37.5,
    lng: 127.0,
    address: "서울"
  });
  assert.match(links.kakao, /37\.5,127/);
  assert.match(links.naver, /map\.naver\.com/);
  const start = new Date("2026-10-24T05:00:00.000Z");
  assert.equal(calendarStamp(start), "20261024T050000Z");
  assert.match(googleCalendarUrl({ title: "결혼식", start }), /20261024T050000Z/);
});
