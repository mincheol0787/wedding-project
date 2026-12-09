import { prisma } from "@/lib/prisma";
import { parseInvitationConfig } from "@/lib/invitation/types";

const openWhere = { status: "PUBLISHED" as const, deletedAt: null, weddingProject: { deletedAt: null } };
const select = { id: true, title: true, config: true, weddingProject: { select: { groomName: true, brideName: true } } };

// 공개 중이고 사진 받기를 켠 청첩장만 돌려준다. 공유 링크 주소로 들어와도 같은 청첩장으로 모인다.
export async function findGuestPhotoInvitation(slug: string) {
  const invitation =
    (await prisma.invitationProject.findFirst({ where: { publicSlug: slug, ...openWhere }, select })) ??
    (await prisma.invitationShareLink.findFirst({
      where: { slug, enabled: true, invitationProject: openWhere },
      select: { invitationProject: { select } }
    }))?.invitationProject;

  if (!invitation || !parseInvitationConfig(invitation.config).guestPhotos) return null;
  return invitation;
}
