import { prisma } from "@/lib/prisma";
import { kstDateKey } from "@/lib/time";

const openWhere = { status: "PUBLISHED" as const, deletedAt: null, weddingProject: { deletedAt: null } };

export async function POST(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const slug = decodeURIComponent((await context.params).slug).trim();
  const invitation =
    (await prisma.invitationProject.findFirst({ where: { publicSlug: slug, ...openWhere }, select: { id: true } })) ??
    (
      await prisma.invitationShareLink.findFirst({
        where: { slug, enabled: true, invitationProject: openWhere },
        select: { invitationProject: { select: { id: true } } }
      })
    )?.invitationProject;

  if (!invitation) {
    return new Response(null, { status: 404 });
  }

  // shortcut: 기기 중복은 브라우저 저장소로만 막는다. 부풀리기가 문제 되면 IP 키로 하루 1회 제한을 붙인다.
  const day = kstDateKey(new Date());
  await prisma.invitationVisit.upsert({
    where: { invitationProjectId_day: { invitationProjectId: invitation.id, day } },
    create: { invitationProjectId: invitation.id, day, count: 1 },
    update: { count: { increment: 1 } }
  });

  return new Response(null, { status: 204 });
}
