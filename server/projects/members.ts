import { prisma } from "@/lib/prisma";
import { createInviteToken } from "@/lib/project/invite";

export async function getProjectCollaborators(projectId: string) {
  return prisma.projectMember.findMany({
    where: { projectId, deletedAt: null },
    orderBy: { createdAt: "asc" },
    select: { id: true, role: true, user: { select: { name: true, email: true } } }
  });
}

// 소유자만 초대 링크를 만들거나 끊을 수 있다. 새로 만들면 예전 링크는 바로 무효가 된다.
export async function setProjectInviteToken(userId: string, projectId: string, enabled: boolean) {
  const result = await prisma.weddingProject.updateMany({
    where: { id: projectId, ownerId: userId, deletedAt: null },
    data: { inviteToken: enabled ? createInviteToken() : null }
  });
  return result.count > 0;
}

export async function removeProjectCollaborator(userId: string, projectId: string, memberId: string) {
  const result = await prisma.projectMember.updateMany({
    where: { id: memberId, projectId, role: { not: "OWNER" }, deletedAt: null, project: { ownerId: userId } },
    data: { deletedAt: new Date() }
  });
  return result.count > 0;
}

export async function findProjectByInviteToken(token: string) {
  return prisma.weddingProject.findFirst({
    where: { inviteToken: token, deletedAt: null },
    select: { id: true, title: true, ownerId: true, groomName: true, brideName: true }
  });
}

export async function joinProjectByInviteToken(userId: string, token: string) {
  const project = await findProjectByInviteToken(token);
  if (!project) return null;
  if (project.ownerId !== userId) {
    await prisma.projectMember.upsert({
      where: { projectId_userId: { projectId: project.id, userId } },
      create: { projectId: project.id, userId, role: "EDITOR" },
      // 소유자 행은 건드리지 않고, 내보냈던 사람은 다시 편집자로 되살린다.
      update: { deletedAt: null }
    });
  }
  return project.id;
}
