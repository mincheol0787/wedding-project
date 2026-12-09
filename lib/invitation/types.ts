import { z } from "zod";

export const invitationTemplateIds = ["soft-rose", "clean-garden", "classic-letter"] as const;
export type InvitationTemplateId = (typeof invitationTemplateIds)[number];

export const invitationGalleryDisplayModes = ["animated", "slide", "full"] as const;
export type InvitationGalleryDisplayMode = (typeof invitationGalleryDisplayModes)[number];

export const invitationFontPresets = ["serif", "modern", "romantic"] as const;
export type InvitationFontPreset = (typeof invitationFontPresets)[number];

export const invitationFontScales = ["normal", "large", "xlarge"] as const;
export const invitationEffects = ["none", "petal", "snow"] as const;
export const NOTICE_MAX = 6;
export const INTERVIEW_MAX = 8;
export const TIMELINE_MAX = 10;

export const invitationSectionIds = [
  "intro",
  "calendar",
  "gallery",
  "timeline",
  "interview",
  "video",
  "location",
  "notice",
  "contacts",
  "gift",
  "rsvp",
  "guestbook"
] as const;
// 나중에 추가된 이야기 섹션: 예전에 저장된 순서에는 사진 갤러리 바로 뒤에 끼워 넣는다.
const storySectionIds = ["timeline", "interview", "video"] as const;
export type InvitationSectionId = (typeof invitationSectionIds)[number];

export const invitationTemplates: Array<{
  id: InvitationTemplateId;
  name: string;
  description: string;
  accentClass: string;
}> = [
  {
    id: "soft-rose",
    name: "Soft Rose",
    description: "은은한 로즈 톤과 여백이 중심이 되는 부드러운 분위기",
    accentClass: "bg-[#f6e8e6]"
  },
  {
    id: "clean-garden",
    name: "Clean Garden",
    description: "그린 포인트와 정돈된 흐름이 돋보이는 산뜻한 분위기",
    accentClass: "bg-[#e8f0e5]"
  },
  {
    id: "classic-letter",
    name: "Classic Letter",
    description: "차분한 종이 질감과 편지 같은 리듬의 클래식한 분위기",
    accentClass: "bg-[#f0e6d8]"
  }
];

export const invitationGalleryItemSchema = z.object({
  id: z.string(),
  src: z.string(),
  thumbSrc: z.string().optional(),
  fileName: z.string(),
  alt: z.string().optional()
});

export const bankAccountSchema = z.object({
  id: z.string(),
  label: z.string(),
  bankName: z.string(),
  accountNumber: z.string(),
  holderName: z.string()
});

export const invitationCopySchema = z.object({
  heroEyebrow: z.string().default("Wedding Invitation"),
  heroDescription: z
    .string()
    .default("두 사람이 같은 방향을 바라보며 새로운 계절을 시작합니다."),
  galleryTitle: z.string().default("우리의 순간"),
  galleryDescription: z.string().default("함께 지나온 장면을 천천히 둘러보세요."),
  locationTitle: z.string().default("오시는 길"),
  locationDescription: z.string().default("예식장 안내와 교통 정보를 확인해 주세요."),
  giftTitle: z.string().default("마음 전하실 곳"),
  giftDescription: z
    .string()
    .default("축하의 마음을 전하고 싶으신 분들을 위해 준비했습니다."),
  rsvpTitle: z.string().default("참석 여부"),
  rsvpDescription: z.string().default("편하게 참석 여부를 남겨 주세요."),
  guestbookTitle: z.string().default("축하 메시지"),
  guestbookDescription: z.string().default("두 사람에게 따뜻한 말을 남겨 주세요."),
  mapButtonLabel: z.string().default("길찾기 열기"),
  saveImageLabel: z.string().default("사진 저장")
});

export const invitationVenueGuideSchema = z.object({
  hall: z.string().default(""),
  floor: z.string().default(""),
  parking: z.string().default(""),
  meal: z.string().default(""),
  extra: z.string().default("")
});

export const invitationGalleryOptionsSchema = z.object({
  displayMode: z.enum(invitationGalleryDisplayModes).default("slide"),
  enableZoom: z.boolean().default(true),
  showSaveButton: z.boolean().default(false),
  mainImageId: z.string().optional().default("")
});

export const invitationDesignSchema = z.object({
  fontPreset: z.enum(invitationFontPresets).default("serif"),
  heroAccentColor: z.string().default("#fff0d0"),
  heroTextColor: z.string().default("#fff0d0"),
  heroOffsetY: z.number().min(-40).max(40).default(0),
  heroMotionSpeed: z.number().min(0.5).max(8).default(3.7),
  autoFocus: z.boolean().default(true),
  // 어르신 하객을 위한 본문 글자 크기
  fontScale: z.enum(invitationFontScales).default("normal"),
  effect: z.enum(invitationEffects).default("none"),
  countdown: z.boolean().default(false)
});

export const invitationPlaceSearchSchema = z.object({
  query: z.string().default(""),
  placeName: z.string().default(""),
  roadAddress: z.string().default(""),
  phone: z.string().default(""),
  placeUrl: z.string().default("")
});

export const invitationVisibilitySchema = z.object({
  essentialNames: z.literal(true).default(true),
  essentialDate: z.literal(true).default(true),
  essentialVenue: z.literal(true).default(true),
  notice: z.boolean().default(true),
  greeting: z.boolean().default(true),
  calendar: z.boolean().default(true),
  gallery: z.boolean().default(true),
  location: z.boolean().default(true),
  venueGuide: z.boolean().default(true),
  gift: z.boolean().default(true),
  rsvp: z.boolean().default(true),
  guestbook: z.boolean().default(true),
  contacts: z.boolean().default(true)
});

export const invitationShareSchema = z.object({
  title: z.string().max(200).default(""),
  description: z.string().max(300).default(""),
  imageId: z.string().default("")
});

export const invitationNoticeSchema = z.object({
  id: z.string(),
  title: z.string().max(40),
  body: z.string().max(500)
});

export const invitationInterviewSchema = z.object({
  id: z.string(),
  question: z.string().max(100),
  answer: z.string().max(1000)
});

export const invitationTimelineSchema = z.object({
  id: z.string(),
  date: z.string().max(20),
  title: z.string().max(40),
  body: z.string().max(300)
});

// 혼주 고인 표기
export const invitationDeceasedSchema = z.object({
  groomFather: z.boolean().default(false),
  groomMother: z.boolean().default(false),
  brideFather: z.boolean().default(false),
  brideMother: z.boolean().default(false)
});

export const invitationEndingSchema = z.object({
  message: z.string().max(500).default(""),
  imageId: z.string().default("")
});

export const DEFAULT_THANKS_MESSAGE =
  "저희 두 사람의 새 출발을 축하해 주셔서 진심으로 감사합니다.\n보내 주신 마음 잊지 않고 예쁘게 잘 살겠습니다.";

// 예식 다음 날부터 같은 주소를 감사 페이지로 바꾼다.
export const invitationThanksSchema = z.object({
  enabled: z.boolean().default(true),
  message: z.string().max(1000).default(DEFAULT_THANKS_MESSAGE)
});

export const invitationConfigSchema = z.object({
  templateId: z.enum(invitationTemplateIds).default("soft-rose"),
  sectionOrder: z.array(z.enum(invitationSectionIds)).default(invitationSectionIds.slice()),
  copy: invitationCopySchema.default(() => invitationCopySchema.parse({})),
  galleryOptions: invitationGalleryOptionsSchema.default(() =>
    invitationGalleryOptionsSchema.parse({})
  ),
  venueGuide: invitationVenueGuideSchema.default(() => invitationVenueGuideSchema.parse({})),
  design: invitationDesignSchema.default(() => invitationDesignSchema.parse({})),
  placeSearch: invitationPlaceSearchSchema.default(() => invitationPlaceSearchSchema.parse({})),
  visibility: invitationVisibilitySchema.default(() => invitationVisibilitySchema.parse({})),
  bankAccounts: z.array(bankAccountSchema).default([]),
  declineWreath: z.boolean().default(false),
  bgmUrl: z.string().max(500).default(""),
  share: invitationShareSchema.default(() => invitationShareSchema.parse({})),
  thanks: invitationThanksSchema.default(() => invitationThanksSchema.parse({})),
  notices: z.array(invitationNoticeSchema).max(NOTICE_MAX).default([]),
  deceased: invitationDeceasedSchema.default(() => invitationDeceasedSchema.parse({})),
  ending: invitationEndingSchema.default(() => invitationEndingSchema.parse({})),
  rsvpPopup: z.boolean().default(false),
  rsvpShuttle: z.boolean().default(false),
  videoUrl: z.string().max(300).default(""),
  interviews: z.array(invitationInterviewSchema).max(INTERVIEW_MAX).default([]),
  timeline: z.array(invitationTimelineSchema).max(TIMELINE_MAX).default([]),
  // 예식장 QR로 하객 사진 받기
  guestPhotos: z.boolean().default(false),
  rsvpNotify: z.boolean().default(true)
});

export type InvitationGalleryItem = z.infer<typeof invitationGalleryItemSchema>;
export type BankAccount = z.infer<typeof bankAccountSchema>;
export type InvitationCopy = z.infer<typeof invitationCopySchema>;
export type InvitationVenueGuide = z.infer<typeof invitationVenueGuideSchema>;
export type InvitationGalleryOptions = z.infer<typeof invitationGalleryOptionsSchema>;
export type InvitationDesign = z.infer<typeof invitationDesignSchema>;
export type InvitationPlaceSearch = z.infer<typeof invitationPlaceSearchSchema>;
export type InvitationVisibility = z.infer<typeof invitationVisibilitySchema>;
export type InvitationNotice = z.infer<typeof invitationNoticeSchema>;
export type InvitationInterview = z.infer<typeof invitationInterviewSchema>;
export type InvitationTimelineItem = z.infer<typeof invitationTimelineSchema>;
export type InvitationConfig = z.infer<typeof invitationConfigSchema>;

export function getDefaultSectionOrder(templateId: InvitationTemplateId): InvitationSectionId[] {
  switch (templateId) {
    case "clean-garden":
      return ["intro", "calendar", "location", "notice", "contacts", "gallery", "timeline", "interview", "video", "rsvp", "gift", "guestbook"];
    case "classic-letter":
      return ["intro", "calendar", "gallery", "timeline", "interview", "video", "gift", "location", "notice", "contacts", "guestbook", "rsvp"];
    default:
      return ["intro", "calendar", "gallery", "timeline", "interview", "video", "location", "notice", "contacts", "gift", "rsvp", "guestbook"];
  }
}

export function getDefaultFontPreset(templateId: InvitationTemplateId): InvitationFontPreset {
  switch (templateId) {
    case "clean-garden":
      return "modern";
    case "classic-letter":
      return "romantic";
    default:
      return "serif";
  }
}

export function createDefaultInvitationConfig(
  templateId: InvitationTemplateId = "soft-rose"
): InvitationConfig {
  return {
    templateId,
    sectionOrder: getDefaultSectionOrder(templateId),
    copy: invitationCopySchema.parse({}),
    galleryOptions: invitationGalleryOptionsSchema.parse({}),
    venueGuide: invitationVenueGuideSchema.parse({}),
    design: invitationDesignSchema.parse({
      fontPreset: getDefaultFontPreset(templateId)
    }),
    placeSearch: invitationPlaceSearchSchema.parse({}),
    visibility: invitationVisibilitySchema.parse({}),
    bankAccounts: [],
    declineWreath: false,
    bgmUrl: "",
    share: invitationShareSchema.parse({}),
    thanks: invitationThanksSchema.parse({}),
    notices: [],
    deceased: invitationDeceasedSchema.parse({}),
    ending: invitationEndingSchema.parse({}),
    rsvpPopup: false,
    rsvpShuttle: false,
    videoUrl: "",
    interviews: [],
    timeline: [],
    guestPhotos: false,
    rsvpNotify: true
  };
}

export function normalizeSectionOrder(
  sectionOrder: InvitationSectionId[] | undefined,
  templateId: InvitationTemplateId
) {
  const preferred = sectionOrder?.length ? sectionOrder.slice() : getDefaultSectionOrder(templateId);
  // 달력은 나중에 추가된 섹션이라, 예전에 저장된 순서에는 인사말 바로 뒤에 끼워 넣는다.
  if (!preferred.includes("calendar")) {
    preferred.splice(preferred.indexOf("intro") + 1, 0, "calendar");
  }
  // 안내사항도 나중에 추가돼, 오시는 길 바로 뒤에 둔다.
  if (!preferred.includes("notice")) {
    const at = preferred.indexOf("location");
    preferred.splice(at < 0 ? preferred.length : at + 1, 0, "notice");
  }
  const missingStory = storySectionIds.filter((id) => !preferred.includes(id));
  if (missingStory.length) {
    const at = preferred.indexOf("gallery");
    preferred.splice(at < 0 ? preferred.length : at + 1, 0, ...missingStory);
  }
  const merged = [...preferred, ...getDefaultSectionOrder(templateId), ...invitationSectionIds];

  return merged.filter(
    (sectionId, index) =>
      invitationSectionIds.includes(sectionId) && merged.indexOf(sectionId) === index
  ) as InvitationSectionId[];
}

export function parseInvitationConfig(value: unknown): InvitationConfig {
  const parsed = invitationConfigSchema.catch(createDefaultInvitationConfig()).parse(value);

  return {
    ...createDefaultInvitationConfig(parsed.templateId),
    ...parsed,
    design: {
      ...invitationDesignSchema.parse({
        fontPreset: getDefaultFontPreset(parsed.templateId)
      }),
      ...parsed.design,
      fontPreset: parsed.design?.fontPreset ?? getDefaultFontPreset(parsed.templateId)
    },
    visibility: {
      ...invitationVisibilitySchema.parse({}),
      ...parsed.visibility,
      essentialNames: true,
      essentialDate: true,
      essentialVenue: true
    },
    sectionOrder: normalizeSectionOrder(parsed.sectionOrder, parsed.templateId)
  };
}

export function parseInvitationGallery(value: unknown): InvitationGalleryItem[] {
  return z.array(invitationGalleryItemSchema).catch([]).parse(value);
}

// 유튜브 주소(watch, youtu.be, shorts, embed, live)에서 영상 id만 뽑는다. 다른 사이트 주소는 받지 않는다.
export function youtubeVideoId(url: string) {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^(www\.|m\.)/, "");
    let id = "";
    if (host === "youtu.be") id = parsed.pathname.slice(1);
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      id = parsed.searchParams.get("v") ?? parsed.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1] ?? "";
    }
    return /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
