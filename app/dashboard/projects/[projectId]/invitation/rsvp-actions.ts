"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { findOwnedInvitation } from "@/server/invitations/access";

const rsvpUpdateSchema = z.object({
  rsvpId: z.string().min(1),
  attendance: z.enum(["ATTENDING", "NOT_ATTENDING", "UNDECIDED"]),
  side: z.enum(["GROOM", "BRIDE", "BOTH", "UNKNOWN"]),
  guestCount: z.coerce.number().int().min(0).max(20),
  childCount: z.coerce.number().int().min(0).max(20)
});

export type RsvpManageState = { error?: string; message?: string };

export async function manageRsvpAction(projectId: string, formData: FormData): Promise<RsvpManageState> {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const project = await findOwnedInvitation(projectId, session.user.id);
  const rsvpId = formData.get("rsvpId")?.toString();

  if (!project?.invitationProject || !rsvpId) {
    return { error: "참석 응답을 찾을 수 없습니다." };
  }

  const where = { id: rsvpId, invitationProjectId: project.invitationProject.id, deletedAt: null };
  let message: string;

  if (formData.get("intent") === "delete") {
    const result = await prisma.rSVP.updateMany({ where, data: { deletedAt: new Date() } });
    if (!result.count) return { error: "이미 삭제된 응답입니다." };
    message = "참석 응답을 삭제했습니다.";
  } else {
    const parsed = rsvpUpdateSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return { error: "인원은 0~20명 사이로 입력해 주세요." };
    const { attendance, side, guestCount, childCount } = parsed.data;
    const result = await prisma.rSVP.updateMany({ where, data: { attendance, side, guestCount, childCount } });
    if (!result.count) return { error: "참석 응답을 찾을 수 없습니다." };
    message = "참석 응답을 수정했습니다.";
  }

  revalidatePath(`/dashboard/projects/${projectId}/invitation`);
  return { message };
}
