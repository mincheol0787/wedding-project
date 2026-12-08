"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { publicSlugError } from "@/lib/slug";
import { assertGallery, cleanBgmUrl, nextPublishState, removedUploadUrls } from "@/lib/invitation/publish";
import { parseKstDateTime } from "@/lib/time";
import { invitationConfigSchema, invitationGalleryItemSchema, parseInvitationGallery } from "@/lib/invitation/types";
import { del } from "@vercel/blob";
import { updateInvitationProject } from "@/server/invitations/service";
import { z } from "zod";

const invitationFormSchema = z.object({
  title: z.string().min(1, "청첩장 제목을 입력해 주세요."),
  groomName: z.string().min(1, "신랑 이름을 입력해 주세요."),
  brideName: z.string().min(1, "신부 이름을 입력해 주세요."),
  groomFatherName: z.string().optional(),
  groomMotherName: z.string().optional(),
  brideFatherName: z.string().optional(),
  brideMotherName: z.string().optional(),
  contactPhoneGroom: z.string().optional(),
  contactPhoneBride: z.string().optional(),
  eventDate: z.string().optional(),
  greeting: z.string().optional(),
  venueName: z.string().optional(),
  venueAddress: z.string().optional(),
  venueDetail: z.string().optional(),
  mapProvider: z.string().optional(),
  mapLat: z.string().optional(),
  mapLng: z.string().optional(),
  galleryJson: z.string().default("[]"),
  configJson: z.string().default("{}"),
  publicSlug: z.string().max(60).optional(),
  intent: z.enum(["save", "publish", "unpublish"], { message: "저장 방식을 다시 선택해 주세요." })
});

export type InvitationSaveState = {
  error?: string;
  message?: string;
};

export async function saveInvitationAction(
  projectId: string,
  _: InvitationSaveState,
  formData: FormData
): Promise<InvitationSaveState> {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const parsed = invitationFormSchema.safeParse({
    title: formData.get("title"),
    groomName: formData.get("groomName"),
    brideName: formData.get("brideName"),
    groomFatherName: formData.get("groomFatherName")?.toString(),
    groomMotherName: formData.get("groomMotherName")?.toString(),
    brideFatherName: formData.get("brideFatherName")?.toString(),
    brideMotherName: formData.get("brideMotherName")?.toString(),
    contactPhoneGroom: formData.get("contactPhoneGroom")?.toString(),
    contactPhoneBride: formData.get("contactPhoneBride")?.toString(),
    eventDate: formData.get("eventDate")?.toString(),
    greeting: formData.get("greeting")?.toString(),
    venueName: formData.get("venueName")?.toString(),
    venueAddress: formData.get("venueAddress")?.toString(),
    venueDetail: formData.get("venueDetail")?.toString(),
    mapProvider: formData.get("mapProvider")?.toString(),
    mapLat: formData.get("mapLat")?.toString(),
    mapLng: formData.get("mapLng")?.toString(),
    galleryJson: formData.get("galleryJson")?.toString(),
    configJson: formData.get("configJson")?.toString(),
    publicSlug: formData.get("publicSlug")?.toString(),
    intent: formData.get("intent")
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "입력값을 다시 확인해 주세요."
    };
  }

  const project = await prisma.weddingProject.findFirst({
    where: {
      id: projectId,
      deletedAt: null,
      OR: [
        { ownerId: session.user.id },
        {
          members: {
            some: {
              userId: session.user.id,
              deletedAt: null
            }
          }
        }
      ]
    },
    include: {
      invitationProject: true
    }
  });

  if (!project?.invitationProject) {
    return {
      error: "모바일 청첩장 작업을 찾을 수 없습니다."
    };
  }

  let configJson: unknown;
  let galleryJson: unknown;

  try {
    configJson = JSON.parse(parsed.data.configJson);
    galleryJson = JSON.parse(parsed.data.galleryJson);
  } catch {
    return {
      error: "청첩장 설정 데이터가 올바르지 않습니다."
    };
  }

  const config = invitationConfigSchema.safeParse(configJson);
  const gallery = invitationGalleryItemSchema.array().safeParse(galleryJson);

  if (!config.success || !gallery.success) {
    return {
      error: "청첩장 설정을 다시 확인해 주세요."
    };
  }

  const galleryCheck = assertGallery(gallery.data);
  if ("error" in galleryCheck) {
    return galleryCheck;
  }

  const bgm = cleanBgmUrl(config.data.bgmUrl);
  if ("error" in bgm) {
    return bgm;
  }

  const oldSlug = project.invitationProject.publicSlug;
  const publicSlug = parsed.data.publicSlug?.trim().toLowerCase() || oldSlug;

  if (publicSlug !== oldSlug) {
    const slugError = publicSlugError(publicSlug);
    if (slugError) {
      return { error: slugError };
    }

    const taken =
      (await prisma.invitationProject.findUnique({ where: { publicSlug }, select: { id: true } })) ??
      (await prisma.invitationSlugAlias.findFirst({
        where: { slug: publicSlug, invitationProjectId: { not: project.invitationProject.id } },
        select: { slug: true }
      }));
    if (taken) {
      return { error: "이미 사용 중인 주소입니다. 다른 주소를 입력해 주세요." };
    }

    // 예전 주소는 별칭으로 남겨 이미 보낸 링크가 계속 열리게 한다.
    await prisma.$transaction([
      prisma.invitationSlugAlias.deleteMany({ where: { slug: publicSlug } }),
      prisma.invitationSlugAlias.upsert({
        where: { slug: oldSlug },
        create: { slug: oldSlug, invitationProjectId: project.invitationProject.id },
        update: {}
      }),
      prisma.invitationProject.update({ where: { id: project.invitationProject.id }, data: { publicSlug } })
    ]);
  }

  const publishState = nextPublishState(project.invitationProject, parsed.data.intent);
  const eventDate = parsed.data.eventDate ? parseKstDateTime(parsed.data.eventDate) : null;

  await updateInvitationProject({
    invitationProjectId: project.invitationProject.id,
    status: publishState.status,
    publishedAt: publishState.publishedAt,
    title: parsed.data.title,
    greeting: parsed.data.greeting,
    groomName: parsed.data.groomName,
    brideName: parsed.data.brideName,
    groomFatherName: parsed.data.groomFatherName,
    groomMotherName: parsed.data.groomMotherName,
    brideFatherName: parsed.data.brideFatherName,
    brideMotherName: parsed.data.brideMotherName,
    contactPhoneGroom: parsed.data.contactPhoneGroom,
    contactPhoneBride: parsed.data.contactPhoneBride,
    eventDate: eventDate ?? undefined,
    venueName: parsed.data.venueName,
    venueAddress: parsed.data.venueAddress,
    venueDetail: parsed.data.venueDetail,
    mapProvider: parsed.data.mapProvider,
    mapLat: parsed.data.mapLat,
    mapLng: parsed.data.mapLng,
    gallery: gallery.data,
    config: {
      ...config.data,
      bgmUrl: bgm.url
    }
  });

  const removed = removedUploadUrls(parseInvitationGallery(project.invitationProject.gallery), gallery.data);
  if (removed.length && process.env.BLOB_READ_WRITE_TOKEN) {
    // 저장은 이미 끝났으니 파일 정리가 실패해도 사용자에게 오류를 내지 않는다.
    await del(removed).catch((error) => console.error("gallery cleanup failed", error));
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/projects/${projectId}`);
  revalidatePath(`/dashboard/projects/${projectId}/invitation`);
  revalidatePath(`/dashboard/projects/${projectId}/invitation/preview`);
  revalidatePath(`/i/${oldSlug}`);
  revalidatePath(`/i/${publicSlug}`);

  return {
    message: {
      publish: "청첩장을 공개했습니다.",
      unpublish: "청첩장 공개를 중단했습니다. 공개 링크로 더 이상 볼 수 없습니다.",
      save: publishState.status === "PUBLISHED" ? "저장했습니다. 공개 청첩장에 바로 반영됩니다." : "초안을 저장했습니다."
    }[parsed.data.intent]
  };
}
