import { z } from "zod";
import type { InvitationConfig } from "@/lib/invitation/types";

export const SHARE_LINK_MAX = 4;

export const guestSides = ["GROOM", "BRIDE", "BOTH", "UNKNOWN"] as const;
export type GuestSideValue = (typeof guestSides)[number];

export const guestSideLabels: Record<GuestSideValue, string> = {
  GROOM: "신랑측",
  BRIDE: "신부측",
  BOTH: "양측",
  UNKNOWN: "미지정"
};

// 링크마다 기본 청첩장과 다르게 보일 항목. 비워 두면 기본 청첩장 값을 쓴다.
export const shareLinkOverridesSchema = z.object({
  nameOrder: z.enum(["groomFirst", "brideFirst"]).default("groomFirst"),
  greeting: z.string().trim().max(1000).default(""),
  emphasizeParents: z.boolean().default(false),
  accounts: z.enum(["all", "side"]).default("all"),
  coverImageId: z.string().max(100).default(""),
  shareTitle: z.string().trim().max(200).default(""),
  shareDescription: z.string().trim().max(300).default("")
});

export type ShareLinkOverrides = z.infer<typeof shareLinkOverridesSchema>;

export function parseShareLinkOverrides(value: unknown): ShareLinkOverrides {
  const parsed = shareLinkOverridesSchema.safeParse(value ?? {});
  return parsed.success ? parsed.data : shareLinkOverridesSchema.parse({});
}

type LinkForView = { side: GuestSideValue; overrides: ShareLinkOverrides };

export function applyShareLink<T extends { greeting: string | null; parsedConfig: InvitationConfig }>(
  invitation: T,
  link: LinkForView
): T {
  const { overrides, side } = link;
  const config: InvitationConfig = {
    ...invitation.parsedConfig,
    share: {
      ...invitation.parsedConfig.share,
      title: overrides.shareTitle || invitation.parsedConfig.share.title,
      description: overrides.shareDescription || invitation.parsedConfig.share.description,
      imageId: overrides.coverImageId || invitation.parsedConfig.share.imageId
    },
    galleryOptions: {
      ...invitation.parsedConfig.galleryOptions,
      mainImageId: overrides.coverImageId || invitation.parsedConfig.galleryOptions.mainImageId
    },
    bankAccounts:
      overrides.accounts === "side"
        ? sideAccounts(invitation.parsedConfig.bankAccounts, side)
        : invitation.parsedConfig.bankAccounts
  };

  return {
    ...invitation,
    greeting: overrides.greeting || invitation.greeting,
    parsedConfig: config
  };
}

// shortcut: 계좌에 측 칸이 없어 이름표(예: "신랑측", "신부 아버지")로 고른다. 계좌에 측 선택이 생기면 그걸 쓴다.
export function sideAccounts(accounts: InvitationConfig["bankAccounts"], side: GuestSideValue) {
  if (side !== "GROOM" && side !== "BRIDE") return accounts;
  const word = side === "GROOM" ? "신랑" : "신부";
  return accounts.filter((account) => account.label.includes(word));
}
