import { prisma } from "@/lib/prisma";
import { parseInvitationConfig, parseInvitationGallery } from "@/lib/invitation/types";
import { applyShareLink, parseShareLinkOverrides } from "@/lib/invitation/share-links";

const publishedWhere = {
  status: "PUBLISHED" as const,
  deletedAt: null,
  weddingProject: { deletedAt: null }
};

const include = {
  weddingProject: true,
  coverAsset: true,
  template: true,
  guestbookEntries: {
    where: { isHidden: false, deletedAt: null },
    orderBy: { createdAt: "desc" as const },
    take: 50
  }
};

// 기본 주소 또는 켜져 있는 추가 공유 링크 주소로 공개 청첩장을 찾는다. 추가 링크면 링크별 설정을 덮어쓴다.
export async function getPublishedInvitationBySlug(slug: string) {
  const invitation = await prisma.invitationProject.findFirst({
    where: { publicSlug: slug, ...publishedWhere },
    include
  });

  if (invitation) {
    return { ...shape(invitation), shareLink: null };
  }

  const link = await prisma.invitationShareLink.findFirst({
    where: { slug, enabled: true, invitationProject: publishedWhere },
    include: { invitationProject: { include } }
  });

  if (!link) {
    return null;
  }

  const shareLink = {
    id: link.id,
    side: link.side,
    overrides: parseShareLinkOverrides(link.overrides)
  };

  return { ...applyShareLink(shape(link.invitationProject), shareLink), shareLink };
}

function shape<T extends {
  config: unknown;
  gallery: unknown;
  guestbookEntries: { isPrivate: boolean; message: string }[];
}>(invitation: T) {
  return {
    ...invitation,
    guestbookEntries: invitation.guestbookEntries.map((entry) => ({
      ...entry,
      message: entry.isPrivate ? "" : entry.message
    })),
    parsedConfig: parseInvitationConfig(invitation.config),
    parsedGallery: parseInvitationGallery(invitation.gallery)
  };
}
