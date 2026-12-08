"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { lockPasswordError } from "@/lib/invitation/lock";
import { hashPassword } from "@/server/auth/password";
import { findOwnedInvitation } from "@/server/invitations/access";

export type LockState = { error?: string; message?: string };

export async function saveInvitationLockAction(projectId: string, _: LockState, formData: FormData): Promise<LockState> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const invitation = (await findOwnedInvitation(projectId, session.user.id))?.invitationProject;
  if (!invitation) return { error: "청첩장을 찾을 수 없습니다." };

  let accessPasswordHash: string | null = null;
  if (formData.get("intent") === "lock") {
    const password = formData.get("password")?.toString() ?? "";
    const error = lockPasswordError(password);
    if (error) return { error };
    accessPasswordHash = await hashPassword(password);
  }

  await prisma.invitationProject.update({ where: { id: invitation.id }, data: { accessPasswordHash } });
  revalidatePath(`/dashboard/projects/${projectId}/invitation`);
  revalidatePath(`/i/${invitation.publicSlug}`);

  return {
    message: accessPasswordHash
      ? "잠갔습니다. 비밀번호를 아는 사람만 청첩장을 볼 수 있어요. 이미 열어 본 기기도 새 비밀번호를 다시 넣어야 해요."
      : "잠금을 풀었습니다. 링크만 있으면 누구나 볼 수 있어요."
  };
}
