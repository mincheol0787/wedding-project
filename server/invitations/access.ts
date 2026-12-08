import { prisma } from "@/lib/prisma";

// 작업 소유자나 멤버일 때만 청첩장을 돌려준다. 서버 액션 파일 밖에 두어 클라이언트가 직접 부를 수 없게 한다.
export async function findOwnedInvitation(projectId: string, userId: string) {
  return prisma.weddingProject.findFirst({
    where: {
      id: projectId,
      deletedAt: null,
      OR: [
        { ownerId: userId },
        {
          members: {
            some: {
              userId: userId,
              deletedAt: null
            }
          }
        }
      ]
    },
    select: {
      invitationProject: {
        select: {
          id: true,
          publicSlug: true
        }
      }
    }
  });
}
