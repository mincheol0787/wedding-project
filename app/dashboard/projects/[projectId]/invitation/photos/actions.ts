"use server";

import { del } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { findLedgerInvitation } from "@/server/invitations/ledger";

export async function deleteGuestPhotoAction(projectId: string, photoId: string) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const invitation = await findLedgerInvitation(projectId, session.user.id);
  if (!invitation) return { error: "권한이 없습니다." };

  const photo = await prisma.guestPhoto.findFirst({
    where: { id: photoId, invitationProjectId: invitation.id, deletedAt: null },
    select: { id: true, url: true }
  });
  if (!photo) return { error: "이미 지워진 사진입니다." };

  await prisma.guestPhoto.update({ where: { id: photo.id }, data: { deletedAt: new Date() } });
  // 하객 사진은 개인 사진이라 저장소 파일도 함께 지운다.
  if (photo.url.startsWith("https://") && process.env.BLOB_READ_WRITE_TOKEN) {
    await del(photo.url).catch(() => undefined);
  }
  revalidatePath(`/dashboard/projects/${projectId}/invitation/photos`);
  return {};
}
