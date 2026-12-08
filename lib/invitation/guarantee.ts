import { z } from "zod";

const won = z.coerce.number().int().min(0).max(10_000_000);
const people = z.coerce.number().int().min(0).max(10_000);
const rate = z.coerce.number().int().min(0).max(100);

export const guaranteeSettingsSchema = z.object({
  mealPrice: won.default(0),
  childMealPrice: won.default(0),
  invitedGroom: people.default(0),
  invitedBride: people.default(0),
  noReplyRate: rate.default(60),
  undecidedRate: rate.default(50),
  guarantee: people.default(0),
  // 한국 날짜 "YYYY-MM-DD". 비우면 일정을 만들지 않는다.
  deadline: z
    .string()
    .regex(/^(\d{4}-\d{2}-\d{2})?$/, "마감일 형식이 올바르지 않습니다.")
    .default("")
});

export type GuaranteeSettings = z.infer<typeof guaranteeSettingsSchema>;

export function parseGuaranteeSettings(value: unknown): GuaranteeSettings {
  const parsed = guaranteeSettingsSchema.safeParse(value ?? {});
  return parsed.success ? parsed.data : guaranteeSettingsSchema.parse({});
}

export type RsvpCounts = {
  attendingAdults: number;
  attendingChildren: number;
  undecidedPeople: number;
  // 응답한 사람 수: 모든 응답의 성인+아동 합(불참 포함, 한 응답은 최소 1명)
  respondedPeople: number;
};

export function rsvpCounts(
  rsvps: Array<{ attendance: string; guestCount: number; childCount: number }>
): RsvpCounts {
  const counts = { attendingAdults: 0, attendingChildren: 0, undecidedPeople: 0, respondedPeople: 0 };
  for (const rsvp of rsvps) {
    const total = rsvp.guestCount + rsvp.childCount;
    counts.respondedPeople += Math.max(1, total);
    if (rsvp.attendance === "ATTENDING") {
      counts.attendingAdults += rsvp.guestCount;
      counts.attendingChildren += rsvp.childCount;
    } else if (rsvp.attendance === "UNDECIDED") {
      counts.undecidedPeople += Math.max(1, total);
    }
  }
  return counts;
}

// 예상 = 참석 확정 + 미정 × 미정 참석률 + (초대 예정 − 응답한 사람 수) × 미응답 참석률
// 확정 아동만 아동 식대로 계산하고, 미정·미응답은 성인 식대로 본다.
export function guaranteeEstimate(counts: RsvpCounts, settings: GuaranteeSettings) {
  const confirmed = counts.attendingAdults + counts.attendingChildren;
  const noReply = Math.max(0, settings.invitedGroom + settings.invitedBride - counts.respondedPeople);
  const childPrice = settings.childMealPrice || settings.mealPrice;
  const confirmedCost = counts.attendingAdults * settings.mealPrice + counts.attendingChildren * childPrice;
  const costFor = (extra: number) => confirmedCost + extra * settings.mealPrice;

  const expectedExtra = Math.round(
    (counts.undecidedPeople * settings.undecidedRate + noReply * settings.noReplyRate) / 100
  );
  const maxExtra = counts.undecidedPeople + noReply;

  const result = {
    noReply,
    min: { people: confirmed, cost: costFor(0) },
    expected: { people: confirmed + expectedExtra, cost: costFor(expectedExtra) },
    max: { people: confirmed + maxExtra, cost: costFor(maxExtra) }
  };

  const guarantee = settings.guarantee
    ? {
        people: settings.guarantee,
        cost: settings.guarantee * settings.mealPrice,
        diff: settings.guarantee - result.expected.people
      }
    : null;

  return { ...result, guarantee };
}
