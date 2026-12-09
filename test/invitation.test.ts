import assert from "node:assert/strict";
import test from "node:test";
import { guestbookPasswordError, sameGuestPhone } from "../lib/invitation/guest";
import { calendarStamp, directionLinks, googleCalendarUrl, icsEvent } from "../lib/invitation/links";
import { readableHeroColor } from "../lib/invitation/hero-color";
import { GALLERY_MAX, assertGallery, cleanBgmUrl, nextPublishState, removedUploadUrls } from "../lib/invitation/publish";
import { createScheduleSchema } from "../lib/project/schedule";
import { createPublicSlug, publicSlugError } from "../lib/slug";
import { shareCard } from "../lib/invitation/share";
import { dDayLabel, weddingCalendarMonth } from "../lib/invitation/calendar";
import { createDefaultInvitationConfig, invitationConfigSchema, normalizeSectionOrder, parseInvitationConfig, youtubeVideoId } from "../lib/invitation/types";
import { hasProfanity } from "../lib/invitation/profanity";
import { lockPasswordError, lockToken, lockTokenMatches } from "../lib/invitation/lock";
import { recentVisits } from "../lib/invitation/visits";
import { hashPassword, verifyPassword } from "../server/auth/password";
import { oauthEmail } from "../server/auth/oauth-user";
import { deliverableEmails } from "../server/mail";
import { hashResetToken } from "../server/auth/password-reset";
import { applyShareLink, parseShareLinkOverrides } from "../lib/invitation/share-links";
import { parseLedgerCsv, planLedgerImport } from "../lib/invitation/ledger-import";
import { ledgerSummary } from "../lib/invitation/ledger";
import { guaranteeEstimate, parseGuaranteeSettings, rsvpCounts } from "../lib/invitation/guarantee";
import { countdownParts, isAfterWedding } from "../lib/invitation/calendar";
import { thanksConfig } from "../lib/invitation/thanks";
import { createInviteToken, safeCallbackUrl } from "../lib/project/invite";
import { GUEST_PHOTO_MAX, GUEST_PHOTO_MAX_BYTES, guestPhotoError } from "../lib/invitation/guest-photos";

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

test("saving a published invitation keeps it public and keeps the first publish date", () => {
  const firstPublished = new Date("2027-01-01T00:00:00.000Z");
  const published = { status: "PUBLISHED" as const, publishedAt: firstPublished };
  assert.deepEqual(nextPublishState(published, "save"), published);
  assert.deepEqual(nextPublishState(published, "publish"), published);
  assert.deepEqual(nextPublishState(published, "unpublish"), { status: "UNPUBLISHED", publishedAt: firstPublished });

  const now = new Date("2027-02-01T00:00:00.000Z");
  assert.deepEqual(nextPublishState({ status: "DRAFT", publishedAt: null }, "save", now), { status: "DRAFT", publishedAt: null });
  assert.deepEqual(nextPublishState({ status: "DRAFT", publishedAt: null }, "publish", now), { status: "PUBLISHED", publishedAt: now });
  assert.deepEqual(nextPublishState({ status: "UNPUBLISHED", publishedAt: firstPublished }, "publish", now), {
    status: "PUBLISHED",
    publishedAt: firstPublished
  });
});

test("a schedule with only a title and date is accepted as an all-day event", () => {
  // FormData.get returns null for fields the form did not render (time when all-day is checked).
  const parsed = createScheduleSchema.safeParse({
    title: "드레스 투어",
    description: null,
    category: "TODO",
    date: "2027-03-02",
    time: null,
    isAllDay: true
  });
  assert.equal(parsed.success, true);
  assert.equal(parsed.data?.time, undefined);
  assert.equal(parsed.data?.description, undefined);
});

test("schedule errors are in Korean", () => {
  const parsed = createScheduleSchema.safeParse({ title: null, description: null, category: null, date: null, time: null, isAllDay: true });
  assert.equal(parsed.success, false);
  for (const issue of parsed.error?.issues ?? []) {
    assert.match(issue.message, /[가-힣]/);
  }
});

test("guestbook password needs 4+ characters and is stored as a hash", async () => {
  assert.ok(guestbookPasswordError("123"));
  assert.equal(guestbookPasswordError("1234"), null);
  const hash = await hashPassword("1234");
  assert.notEqual(hash, "1234");
  assert.equal(await verifyPassword("1234", hash), true);
  assert.equal(await verifyPassword("4321", hash), false);
});

test("gallery takes up to 60 uploaded photos with thumbnails", () => {
  const blob = "https://abc123.public.blob.vercel-storage.com/gallery/u/";
  const items = Array.from({ length: 60 }, (_, i) => ({ src: `${blob}${i}.jpg`, thumbSrc: `${blob}${i}-t.jpg` }));
  assert.equal(GALLERY_MAX >= 60, true);
  assert.equal(assertGallery(items).ok, true);
  assert.equal("error" in assertGallery([...items, items[0]]), true);
  assert.equal("error" in assertGallery([{ src: `${blob}a.jpg`, thumbSrc: "javascript:alert(1)" }]), true);
});

test("only uploaded photos removed from the gallery are cleaned up", () => {
  const blob = "https://abc123.public.blob.vercel-storage.com/gallery/u/";
  const before = [
    { src: `${blob}a.jpg`, thumbSrc: `${blob}a-t.jpg` },
    { src: `${blob}b.jpg`, thumbSrc: `${blob}b-t.jpg` },
    { src: "data:image/jpeg;base64,aaaa" },
    { src: "https://example.com/c.jpg" }
  ];
  assert.deepEqual(removedUploadUrls(before, [before[0]]), [`${blob}b.jpg`, `${blob}b-t.jpg`]);
});

test("share card uses custom values, else names, KST date, venue and the main photo", () => {
  const blob = "https://abc123.public.blob.vercel-storage.com/gallery/u/";
  const gallery = [
    { id: "a", src: `${blob}a.jpg`, fileName: "a.jpg" },
    { id: "b", src: `${blob}b.jpg`, fileName: "b.jpg" }
  ];
  const config = createDefaultInvitationConfig();
  config.galleryOptions.mainImageId = "b";
  const base = { groomName: "민수", brideName: "지은", eventDate: new Date("2027-05-15T03:30:00.000Z"), venueName: "라비앙", gallery };

  const fallback = shareCard({ ...base, config });
  assert.equal(fallback.title, "민수 · 지은 결혼식");
  assert.match(fallback.description, /2027년 5월 15일.*오후 12:30.*라비앙/);
  assert.equal(fallback.imageUrl, `${blob}b.jpg`);

  config.share = { title: "저희 결혼해요", description: "5월에 만나요", imageId: "a" };
  assert.deepEqual(shareCard({ ...base, config }), { title: "저희 결혼해요", description: "5월에 만나요", imageUrl: `${blob}a.jpg` });

  assert.equal(shareCard({ ...base, config, gallery: [{ id: "a", src: "data:image/jpeg;base64,aa", fileName: "a" }] }).imageUrl, null);
});

test("wedding calendar and D-day follow Korean time", () => {
  // 2027-05-15 12:30 KST. Server runs in UTC, where it is still 03:30 the same day.
  const wedding = new Date("2027-05-15T03:30:00.000Z");
  const month = weddingCalendarMonth(wedding);
  assert.deepEqual([month.year, month.month, month.day], [2027, 5, 15]);
  assert.deepEqual(month.weeks[0], [null, null, null, null, null, null, 1]); // 2027-05-01 is a Saturday
  assert.equal(month.weeks.flat().filter(Boolean).length, 31);

  // 2027-05-14 23:30 KST is 14:30 UTC: one day left in Korea.
  assert.equal(dDayLabel(wedding, new Date("2027-05-14T14:30:00.000Z")), "D-1");
  // 2027-05-15 00:10 KST is 2027-05-14 15:10 UTC: already the wedding day in Korea.
  assert.equal(dDayLabel(wedding, new Date("2027-05-14T15:10:00.000Z")), "D-DAY");
  assert.equal(dDayLabel(wedding, new Date("2027-05-17T01:00:00.000Z")), "D+2");
  // Late-night wedding: 2027-05-15 23:00 KST is 14:00 UTC on the 15th, calendar still shows the 15th.
  assert.equal(weddingCalendarMonth(new Date("2027-05-15T14:00:00.000Z")).day, 15);
});

test("older saved section orders get the calendar right after the greeting", () => {
  const order = normalizeSectionOrder(["intro", "gallery", "location", "contacts", "gift", "rsvp", "guestbook"], "soft-rose");
  assert.deepEqual(order.slice(0, 3), ["intro", "calendar", "gallery"]);
  assert.equal(order.filter((id) => id === "calendar").length, 1);
});

test("directions still work with only an address", () => {
  const links = directionLinks({ name: "라비앙", address: "서울 강남구 테헤란로 1" });
  assert.match(links.kakao, /map\.kakao\.com\/link\/search\//);
  assert.match(links.naver, /map\.naver\.com/);
  assert.equal(links.tmap, null);
});

test("public addresses are short ascii and validated", () => {
  const slug = createPublicSlug();
  assert.match(slug, /^[a-z0-9]{8}$/);
  assert.equal(publicSlugError(slug), null);
  assert.equal(publicSlugError("minsu-jieun-0515"), null);
  assert.ok(publicSlugError("민수"));
  assert.ok(publicSlugError("ab"));
  assert.ok(publicSlugError("-abc"));
  assert.ok(publicSlugError("sample"));
});

test("share link overrides only what it sets and keeps the rest", () => {
  const parsedConfig = createDefaultInvitationConfig("soft-rose");
  parsedConfig.share.title = "기본 제목";
  parsedConfig.bankAccounts = [
    { id: "1", label: "신랑측", bankName: "국민", accountNumber: "1", holderName: "가" },
    { id: "2", label: "신부 아버지", bankName: "신한", accountNumber: "2", holderName: "나" }
  ];
  const base = { greeting: "기본 인사", parsedConfig };

  const empty = applyShareLink(base, { side: "BRIDE", overrides: parseShareLinkOverrides({}) });
  assert.equal(empty.greeting, "기본 인사");
  assert.equal(empty.parsedConfig.share.title, "기본 제목");
  assert.equal(empty.parsedConfig.bankAccounts.length, 2);

  const bride = applyShareLink(base, {
    side: "BRIDE",
    overrides: parseShareLinkOverrides({ greeting: "혼주 인사", accounts: "side", coverImageId: "p3", shareTitle: "신부측 초대" })
  });
  assert.equal(bride.greeting, "혼주 인사");
  assert.deepEqual(bride.parsedConfig.bankAccounts.map((a) => a.id), ["2"]);
  assert.equal(bride.parsedConfig.galleryOptions.mainImageId, "p3");
  assert.equal(bride.parsedConfig.share.imageId, "p3");
  assert.equal(bride.parsedConfig.share.title, "신부측 초대");
  assert.equal(parsedConfig.share.title, "기본 제목", "base config is not mutated");
  assert.equal(parseShareLinkOverrides({ nameOrder: "bad" }).nameOrder, "groomFirst");
});

test("ledger csv parses five columns and merges by phone", () => {
  const { rows } = parseLedgerCsv('﻿이름,측,금액,연락처,메모\n김철수,신랑측,"100,000",010-1111-2222,회사\n이영희,신부,50000,,\n김철수,신부,30000,,대학\n박민,,,010-9999-0000,\n박민,,70000,01099990000,\n');
  assert.equal(rows.length, 5);
  assert.deepEqual(rows[0], { name: "김철수", side: "GROOM", amount: 100000, phone: "010-1111-2222", memo: "회사" });
  assert.equal(rows[1].side, "BRIDE");
  assert.equal(parseLedgerCsv("측,금액\n,1000").error !== undefined, true);

  const plan = planLedgerImport([{ id: "e1", name: "김철수", phone: "01011112222" }], rows);
  assert.deepEqual(plan.updates.map((u) => u.id), ["e1"]);
  assert.equal(plan.creates.length, 3, "same phone twice in one file becomes one row");
  assert.equal(plan.creates.find((c) => c.row.name === "김철수")?.duplicateSuspect, true);
  assert.equal(plan.creates.find((c) => c.row.name === "박민")?.row.amount, 70000);

  const summary = ledgerSummary([
    { side: "GROOM", amount: 100000, thanked: true },
    { side: "GROOM", amount: null, thanked: false },
    { side: "BRIDE", amount: 50000, thanked: false }
  ]);
  assert.equal(summary.total, 150000);
  assert.equal(summary.thanked, 1);
  assert.deepEqual(summary.sides.GROOM, { count: 2, amount: 100000 });
});

test("guarantee estimate follows the published formula", () => {
  const counts = rsvpCounts([
    { attendance: "ATTENDING", guestCount: 2, childCount: 1 },
    { attendance: "ATTENDING", guestCount: 1, childCount: 0 },
    { attendance: "UNDECIDED", guestCount: 2, childCount: 0 },
    { attendance: "NOT_ATTENDING", guestCount: 0, childCount: 0 }
  ]);
  assert.deepEqual(counts, { attendingAdults: 3, attendingChildren: 1, undecidedPeople: 2, respondedPeople: 7 });

  const settings = parseGuaranteeSettings({ mealPrice: 50000, childMealPrice: 30000, invitedGroom: 60, invitedBride: 47, guarantee: 70 });
  const result = guaranteeEstimate(counts, settings);
  // 미응답 = 107 - 7 = 100, 예상 = 4 + 2×0.5 + 100×0.6 = 65
  assert.equal(result.noReply, 100);
  assert.deepEqual(result.min, { people: 4, cost: 3 * 50000 + 30000 });
  assert.equal(result.expected.people, 65);
  assert.equal(result.expected.cost, 180000 + 61 * 50000);
  assert.equal(result.max.people, 106);
  assert.deepEqual(result.guarantee, { people: 70, cost: 3_500_000, diff: 5 });

  const fewInvited = guaranteeEstimate(counts, parseGuaranteeSettings({ invitedGroom: 3 }));
  assert.equal(fewInvited.noReply, 0, "invited below responders counts as no one left");
  assert.equal(parseGuaranteeSettings({}).noReplyRate, 60);
});

test("thanks page starts at midnight KST the day after the wedding", () => {
  const wedding = new Date("2027-05-15T12:30:00+09:00");
  assert.equal(isAfterWedding(wedding, new Date("2027-05-15T23:59:00+09:00")), false);
  assert.equal(isAfterWedding(wedding, new Date("2027-05-16T00:00:00+09:00")), true);
  assert.equal(isAfterWedding(null, new Date("2030-01-01T00:00:00Z")), false);

  const config = createDefaultInvitationConfig("soft-rose");
  assert.equal(config.thanks.enabled, true);
  const thanks = thanksConfig(config);
  assert.deepEqual(
    [thanks.visibility.rsvp, thanks.visibility.gift, thanks.visibility.location, thanks.visibility.calendar, thanks.visibility.gallery],
    [false, false, false, false, true]
  );
});

test("guestbook blocks swear words even with spaces or symbols, but not 시발점", () => {
  assert.equal(hasProfanity("결혼 축하해요!"), false);
  assert.equal(hasProfanity("씨 발"), true);
  assert.equal(hasProfanity("ㅅ.ㅂ 부럽다"), true);
  assert.equal(hasProfanity("F*U*C*K"), true);
  assert.equal(hasProfanity("새로운 시발점이 되길"), false);
});

test("countdown splits the remaining time and stops after the ceremony", () => {
  const target = new Date("2027-05-15T03:00:00Z");
  assert.deepEqual(countdownParts(target, new Date("2027-05-13T01:58:30Z")), { days: 2, hours: 1, minutes: 1, seconds: 30 });
  assert.equal(countdownParts(target, target), null);
});

test("older configs get notices, effects and endings off by default; notice goes after location", () => {
  const config = parseInvitationConfig({ templateId: "soft-rose", sectionOrder: ["intro", "calendar", "gallery", "location", "contacts", "gift", "rsvp", "guestbook"] });
  assert.deepEqual(config.notices, []);
  assert.equal(config.design.fontScale, "normal");
  assert.equal(config.design.effect, "none");
  assert.equal(config.design.countdown, false);
  assert.equal(config.rsvpPopup, false);
  assert.equal(config.deceased.groomFather, false);
  assert.equal(config.ending.message, "");
  assert.equal(config.sectionOrder[config.sectionOrder.indexOf("location") + 1], "notice");
  assert.equal(config.sectionOrder.filter((id) => id === "notice").length, 1);
});

test("notices are capped and hidden on the thanks page with the rsvp popup", () => {
  const notice = { id: "n", title: "셔틀버스", body: "" };
  assert.equal(invitationConfigSchema.safeParse({ notices: Array(7).fill(notice) }).success, false);
  const config = { ...createDefaultInvitationConfig(), notices: [notice], rsvpPopup: true };
  const thanks = thanksConfig(config);
  assert.equal(thanks.visibility.notice, false);
  assert.equal(thanks.rsvpPopup, false);
});

test("lock cookie only matches the current password hash", () => {
  const token = lockToken("inv1", "hash-a", "secret");
  assert.equal(lockTokenMatches(token, "inv1", "hash-a", "secret"), true);
  assert.equal(lockTokenMatches(token, "inv1", "hash-b", "secret"), false); // 비밀번호를 바꾸면 무효
  assert.equal(lockTokenMatches(token, "inv2", "hash-a", "secret"), false);
  assert.equal(lockTokenMatches(undefined, "inv1", "hash-a", "secret"), false);
  assert.equal(lockTokenMatches("short", "inv1", "hash-a", "secret"), false);
  assert.ok(lockPasswordError("123"));
  assert.equal(lockPasswordError("1234"), null);
});

test("recent visits fill missing Korean days with zero", () => {
  const now = new Date("2026-12-08T16:00:00Z"); // 한국 12월 9일 01:00
  const recent = recentVisits([{ day: "2026-12-09", count: 3 }, { day: "2026-12-03", count: 2 }, { day: "2026-11-01", count: 9 }], now);
  assert.equal(recent.length, 7);
  assert.deepEqual(recent[0], { day: "2026-12-03", count: 2 });
  assert.deepEqual(recent[6], { day: "2026-12-09", count: 3 });
  assert.equal(recent.reduce((sum, item) => sum + item.count, 0), 5);
});

test("shuttle question is off for older configs", () => {
  assert.equal(parseInvitationConfig({}).rsvpShuttle, false);
});

test("hero text stays readable without a cover photo", () => {
  assert.equal(readableHeroColor("#fff0d0", false, "#242424"), "#242424");
  assert.equal(readableHeroColor("#fff0d0", true, "#242424"), "#fff0d0");
  assert.equal(readableHeroColor("#7a2e3a", false, "#242424"), "#7a2e3a");
});

test("calendar file carries UID and DTSTAMP", () => {
  const ics = icsEvent({ uid: "inv1", title: "결혼식", start: new Date("2027-04-24T04:00:00Z") });
  assert.match(ics, /UID:inv1@mcpage/);
  assert.match(ics, /DTSTAMP:\d{8}T\d{6}Z/);
});

test("login callback stays on this site", () => {
  assert.equal(safeCallbackUrl("/join/abc"), "/join/abc");
  assert.equal(safeCallbackUrl("https://evil.example"), "/dashboard");
  assert.equal(safeCallbackUrl("//evil.example"), "/dashboard");
  assert.equal(safeCallbackUrl("/\\evil.example"), "/dashboard");
  assert.equal(safeCallbackUrl(undefined), "/dashboard");
  assert.notEqual(createInviteToken(), createInviteToken());
  assert.ok(createInviteToken().length >= 24);
});

test("youtube links become a video id and other sites are refused", () => {
  assert.equal(youtubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10"), "dQw4w9WgXcQ");
  assert.equal(youtubeVideoId("https://youtu.be/dQw4w9WgXcQ?si=abc"), "dQw4w9WgXcQ");
  assert.equal(youtubeVideoId("https://m.youtube.com/shorts/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(youtubeVideoId("https://vimeo.com/123"), null);
  assert.equal(youtubeVideoId("https://evil.example/watch?v=dQw4w9WgXcQ"), null);
  assert.equal(youtubeVideoId("not a url"), null);
});

test("older saved orders get the story sections right after the gallery", () => {
  const order = normalizeSectionOrder(["intro", "calendar", "gallery", "location", "notice", "contacts", "gift", "rsvp", "guestbook"], "soft-rose");
  assert.deepEqual(order.slice(2, 6), ["gallery", "timeline", "interview", "video"]);
  assert.equal(new Set(order).size, order.length);
  assert.equal(parseInvitationConfig({}).timeline.length, 0);
  assert.equal(invitationConfigSchema.safeParse({ interviews: Array.from({ length: 9 }, (_, i) => ({ id: `${i}`, question: "q", answer: "" })) }).success, false);
});

test("guest photo uploads only take small jpegs and stop at the cap", () => {
  assert.equal(guestPhotoError({ type: "image/jpeg", size: 500_000 }, 0), null);
  assert.ok(guestPhotoError({ type: "image/png", size: 500_000 }, 0));
  assert.ok(guestPhotoError({ type: "image/jpeg", size: GUEST_PHOTO_MAX_BYTES + 1 }, 0));
  assert.ok(guestPhotoError({ type: "image/jpeg", size: 1000 }, GUEST_PHOTO_MAX));
  assert.equal(parseInvitationConfig({}).guestPhotos, false);
});

test("kakao users without a free email get a private placeholder", () => {
  const profile = { provider: "kakao", providerAccountId: "123", email: "a@b.com" };
  assert.equal(oauthEmail(profile, false), "a@b.com");
  assert.equal(oauthEmail(profile, true), "kakao-123@users.noreply.mcpage.kro.kr");
  assert.equal(oauthEmail({ provider: "kakao", providerAccountId: "9" }, false), "kakao-9@users.noreply.mcpage.kro.kr");
});

test("mail skips placeholder addresses and reset tokens are stored hashed", () => {
  assert.deepEqual(deliverableEmails(["a@b.com", "kakao-1@users.noreply.mcpage.kro.kr", "a@b.com"]), ["a@b.com"]);
  assert.equal(hashResetToken("abc"), hashResetToken("abc"));
  assert.notEqual(hashResetToken("abc"), "abc");
});
