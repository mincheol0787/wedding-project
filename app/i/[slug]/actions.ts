"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { clientKey, guestbookPasswordError, sameGuestPhone } from "@/lib/invitation/guest";
import { PROFANITY_ERROR, hasProfanity } from "@/lib/invitation/profanity";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { isUnlocked, rememberUnlock } from "@/server/invitations/lock";
import { notifyNewRsvp } from "@/server/invitations/notify";
import { z } from "zod";

const rsvpSchema = z.object({
  name: z.string().trim().min(1, "이름을 입력해 주세요.").max(40),
  phone: z.string().trim().max(30).optional(),
  side: z.enum(["GROOM", "BRIDE", "BOTH", "UNKNOWN"]),
  attendance: z.enum(["ATTENDING", "NOT_ATTENDING", "UNDECIDED"]),
  guestCount: z.coerce.number().int().min(0).max(20),
  childCount: z.coerce.number().int().min(0).max(20),
  mealOption: z.enum(["식사", "식사 안 함", "미정"]).optional(),
  shuttle: z.enum(["yes", "no"]).optional(),
  message: z.string().trim().max(500).optional(),
  privacyConsent: z.literal("on")
});

const guestbookSchema = z.object({
  name: z.string().trim().min(1, "이름을 입력해 주세요.").max(40),
  message: z.string().trim().min(1, "메시지를 입력해 주세요.").max(500),
  password: z.string({ message: "비밀번호를 입력해 주세요." }).superRefine((value, ctx) => {
    const error = guestbookPasswordError(value);
    if (error) ctx.addIssue({ code: "custom", message: error });
  }),
  isPrivate: z.string().optional()
});

const guestbookManageSchema = z.object({
  entryId: z.string({ message: "방명록 글을 찾을 수 없습니다." }).min(1, "방명록 글을 찾을 수 없습니다."),
  password: z.string({ message: "비밀번호를 입력해 주세요." }).min(1, "비밀번호를 입력해 주세요.").max(64),
  intent: z.enum(["edit", "delete"], { message: "수정 또는 삭제를 선택해 주세요." }),
  message: z.string().trim().max(500, "메시지는 500자까지 남길 수 있습니다.").optional()
});

export type PublicFormState = {
  error?: string;
  message?: string;
};

const WINDOW_MS = 10 * 60 * 1000;
const WINDOW_MAX = 8;
const UNLOCK_WINDOW_MS = 10 * 60 * 1000;
const UNLOCK_CLIENT_MAX = 5;
const UNLOCK_TOTAL_MAX = 30;

export async function submitRsvpAction(
  slug: string,
  _: PublicFormState,
  formData: FormData
): Promise<PublicFormState> {
  const invitation = await findOpenInvitation(slug);

  if (!invitation) {
    return { error: "청첩장을 찾을 수 없습니다." };
  }

  if (!invitation.rsvpEnabled) {
    return { error: "참석 여부를 받지 않는 청첩장입니다." };
  }

  if (await isFlooding(invitation.id, "rsvp")) {
    return { error: "잠시 후 다시 보내 주세요." };
  }

  const parsed = rsvpSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone")?.toString() ?? "",
    side: formData.get("side"),
    attendance: formData.get("attendance"),
    guestCount: formData.get("guestCount"),
    childCount: formData.get("childCount") || 0,
    mealOption: formData.get("mealOption")?.toString() || undefined,
    shuttle: formData.get("shuttle")?.toString() || undefined,
    message: formData.get("message")?.toString() ?? "",
    privacyConsent: formData.get("privacyConsent")
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "입력값을 다시 확인해 주세요."
    };
  }

  const data = {
    name: parsed.data.name,
    phone: parsed.data.phone || null,
    side:
      invitation.shareLink && invitation.shareLink.side !== "UNKNOWN"
        ? invitation.shareLink.side
        : parsed.data.side,
    shareLinkId: invitation.shareLink?.id ?? null,
    attendance: parsed.data.attendance,
    guestCount: parsed.data.guestCount,
    childCount: parsed.data.childCount,
    mealOption: parsed.data.mealOption,
    shuttle: parsed.data.shuttle ? parsed.data.shuttle === "yes" : null,
    message: parsed.data.message || null,
    privacyConsent: true,
    ipAddress: await requestClientKey()
  };

  // shortcut: compares every RSVP phone for this invitation in memory, add a normalized phone column past a few hundred guests.
  const existing = parsed.data.phone
    ? (
        await prisma.rSVP.findMany({
          where: {
            invitationProjectId: invitation.id,
            deletedAt: null,
            phone: { not: null }
          },
          select: { id: true, phone: true }
        })
      ).find((row) => sameGuestPhone(row.phone, parsed.data.phone))
    : undefined;

  if (existing) {
    await prisma.rSVP.update({
      where: { id: existing.id },
      data
    });
  } else {
    await prisma.rSVP.create({
      data: {
        invitationProjectId: invitation.id,
        ...data
      }
    });
    // 수정은 알리지 않고 새 응답만 알린다. 메일은 하객 응답을 기다리게 하지 않도록 응답 후에 보낸다.
    after(() => notifyNewRsvp(invitation.id, data).catch((error) => console.error("rsvp notify failed", error)));
  }

  revalidatePath(`/i/${slug}`);

  return {
    message: existing ? "참석 여부를 수정했습니다." : "참석 여부를 전달했습니다."
  };
}

export async function submitGuestbookAction(
  slug: string,
  _: PublicFormState,
  formData: FormData
): Promise<PublicFormState> {
  const invitation = await findOpenInvitation(slug);

  if (!invitation) {
    return { error: "청첩장을 찾을 수 없습니다." };
  }

  if (!invitation.guestbookEnabled) {
    return { error: "방명록을 받지 않는 청첩장입니다." };
  }

  if (await isFlooding(invitation.id, "guestbook")) {
    return { error: "잠시 후 다시 남겨 주세요." };
  }

  const parsed = guestbookSchema.safeParse({
    name: formData.get("name"),
    message: formData.get("message"),
    password: formData.get("password")?.toString() ?? "",
    isPrivate: formData.get("isPrivate")?.toString()
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "입력값을 다시 확인해 주세요."
    };
  }

  if (hasProfanity(`${parsed.data.name} ${parsed.data.message}`)) {
    return { error: PROFANITY_ERROR };
  }

  await prisma.guestbook.create({
    data: {
      invitationProjectId: invitation.id,
      name: parsed.data.name,
      message: parsed.data.message,
      passwordHash: await hashPassword(parsed.data.password),
      isPrivate: parsed.data.isPrivate === "on",
      ipAddress: await requestClientKey()
    }
  });

  revalidatePath(`/i/${slug}`);

  return { message: "축하 메시지가 등록되었습니다." };
}

export async function manageGuestbookEntryAction(
  slug: string,
  _: PublicFormState,
  formData: FormData
): Promise<PublicFormState> {
  const invitation = await findOpenInvitation(slug);

  if (!invitation) {
    return { error: "청첩장을 찾을 수 없습니다." };
  }

  const parsed = guestbookManageSchema.safeParse({
    entryId: formData.get("entryId")?.toString(),
    password: formData.get("password")?.toString() ?? "",
    intent: formData.get("intent")?.toString(),
    message: formData.get("message")?.toString()
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "입력값을 다시 확인해 주세요." };
  }

  if (parsed.data.intent === "edit" && !parsed.data.message) {
    return { error: "메시지를 입력해 주세요." };
  }

  if (parsed.data.intent === "edit" && hasProfanity(parsed.data.message ?? "")) {
    return { error: PROFANITY_ERROR };
  }

  const entry = await prisma.guestbook.findFirst({
    where: { id: parsed.data.entryId, invitationProjectId: invitation.id, deletedAt: null },
    select: { id: true, passwordHash: true }
  });

  // shortcut: no per-entry lockout; bcrypt cost (12) slows guessing, add a Redis attempt counter if abuse shows up.
  if (!entry?.passwordHash || !(await verifyPassword(parsed.data.password, entry.passwordHash))) {
    return { error: "비밀번호가 맞지 않습니다." };
  }

  await prisma.guestbook.update({
    where: { id: entry.id },
    data: parsed.data.intent === "delete" ? { deletedAt: new Date() } : { message: parsed.data.message }
  });

  revalidatePath(`/i/${slug}`);

  return { message: parsed.data.intent === "delete" ? "방명록 글을 삭제했습니다." : "방명록 글을 수정했습니다." };
}

export async function unlockInvitationAction(
  slug: string,
  _: PublicFormState,
  formData: FormData
): Promise<PublicFormState> {
  const invitation = await findPublishedInvitation(slug);
  if (!invitation?.accessPasswordHash) {
    return { error: "청첩장을 찾을 수 없습니다." };
  }

  const key = await requestClientKey();
  const since = new Date(Date.now() - UNLOCK_WINDOW_MS);
  const [mine, total] = await Promise.all([
    prisma.invitationUnlockFailure.count({ where: { invitationProjectId: invitation.id, clientKey: key, createdAt: { gte: since } } }),
    prisma.invitationUnlockFailure.count({ where: { invitationProjectId: invitation.id, createdAt: { gte: since } } })
  ]);
  // 기기당 5번, 청첩장 전체 30번을 10분 안에 틀리면 잠시 막아 4자리 비밀번호 대입을 막는다.
  if (mine >= UNLOCK_CLIENT_MAX || total >= UNLOCK_TOTAL_MAX) {
    return { error: "비밀번호를 여러 번 틀렸습니다. 10분 뒤에 다시 시도해 주세요." };
  }

  const password = formData.get("password")?.toString() ?? "";
  if (!password || !(await verifyPassword(password, invitation.accessPasswordHash))) {
    await prisma.invitationUnlockFailure.create({ data: { invitationProjectId: invitation.id, clientKey: key } });
    return { error: "비밀번호가 맞지 않습니다." };
  }

  await rememberUnlock({ id: invitation.id, accessPasswordHash: invitation.accessPasswordHash });
  revalidatePath(`/i/${slug}`);
  return { message: "열었습니다." };
}

const openWhere = {
  status: "PUBLISHED" as const,
  deletedAt: null,
  weddingProject: { deletedAt: null }
};
const openSelect = { id: true, rsvpEnabled: true, guestbookEnabled: true, accessPasswordHash: true };

// 잠긴 청첩장은 이 기기에서 비밀번호로 연 뒤에만 응답·방명록을 받는다.
async function findOpenInvitation(slug: string) {
  const invitation = await findPublishedInvitation(slug);
  return invitation && (await isUnlocked(invitation)) ? invitation : null;
}

// 기본 주소 또는 켜져 있는 추가 공유 링크. 추가 링크면 그 링크의 id와 측도 돌려준다.
async function findPublishedInvitation(slug: string) {
  const invitation = await prisma.invitationProject.findFirst({
    where: { publicSlug: slug, ...openWhere },
    select: openSelect
  });
  if (invitation) return { ...invitation, shareLink: null };

  const link = await prisma.invitationShareLink.findFirst({
    where: { slug, enabled: true, invitationProject: openWhere },
    select: { id: true, side: true, invitationProject: { select: openSelect } }
  });
  return link ? { ...link.invitationProject, shareLink: { id: link.id, side: link.side } } : null;
}

async function requestClientKey() {
  const headerStore = await headers();
  const ip =
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip") ||
    "unknown";
  return clientKey(ip);
}

async function isFlooding(invitationProjectId: string, kind: "rsvp" | "guestbook") {
  const since = new Date(Date.now() - WINDOW_MS);
  const key = await requestClientKey();
  const where = {
    invitationProjectId,
    ipAddress: key,
    createdAt: { gte: since },
    deletedAt: null
  };
  const count =
    kind === "rsvp"
      ? await prisma.rSVP.count({ where })
      : await prisma.guestbook.count({ where });
  return count >= WINDOW_MAX;
}
