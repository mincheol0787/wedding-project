import { prisma } from "@/lib/prisma";

// 기본 주소, 다른 청첩장의 예전 주소, 추가 공유 링크 주소는 모두 /i/ 아래 한 이름 공간을 쓴다.
export async function isPublicSlugTaken(slug: string, invitationProjectId: string, exceptLinkId?: string) {
  const [invitation, alias, link] = await Promise.all([
    prisma.invitationProject.findUnique({ where: { publicSlug: slug }, select: { id: true } }),
    prisma.invitationSlugAlias.findFirst({
      where: { slug, invitationProjectId: { not: invitationProjectId } },
      select: { slug: true }
    }),
    prisma.invitationShareLink.findFirst({
      where: { slug, ...(exceptLinkId ? { id: { not: exceptLinkId } } : {}) },
      select: { id: true }
    })
  ]);
  return Boolean(invitation || alias || link);
}
