import { prisma } from "@/lib/prisma";
import { sameGuestPhone } from "@/lib/invitation/guest";

// 장부에는 축의금이 있어 소유자와 편집자만 연다. 보기 전용 멤버는 막는다.
export async function findLedgerInvitation(projectId: string, userId: string) {
  const project = await prisma.weddingProject.findFirst({
    where: {
      id: projectId,
      deletedAt: null,
      OR: [
        { ownerId: userId },
        { members: { some: { userId, deletedAt: null, role: { in: ["OWNER", "EDITOR"] } } } }
      ]
    },
    select: { title: true, invitationProject: { select: { id: true, publicSlug: true } } }
  });
  return project?.invitationProject ? { ...project.invitationProject, projectTitle: project.title } : null;
}

// 참석 응답을 장부에 옮긴다. 응답이 장부 줄보다 나중에 바뀌었을 때만 이름·연락처·측을 덮어써서 장부에서 고친 값을 지킨다.
export async function syncLedgerFromRsvps(invitationProjectId: string) {
  const [rsvps, entries] = await Promise.all([
    prisma.rSVP.findMany({
      where: { invitationProjectId, deletedAt: null },
      select: { id: true, name: true, phone: true, side: true, updatedAt: true }
    }),
    prisma.guestLedgerEntry.findMany({
      where: { invitationProjectId, deletedAt: null },
      select: { id: true, rsvpId: true, phone: true, updatedAt: true }
    })
  ]);
  const byRsvp = new Map(entries.filter((entry) => entry.rsvpId).map((entry) => [entry.rsvpId, entry]));
  const unlinked = entries.filter((entry) => !entry.rsvpId);
  const creates: Array<{ name: string; phone: string | null; side: typeof rsvps[number]["side"]; invitationProjectId: string; rsvpId: string }> = [];

  for (const rsvp of rsvps) {
    const fields = { name: rsvp.name, phone: rsvp.phone, side: rsvp.side };
    const linked = byRsvp.get(rsvp.id);
    if (linked) {
      if (rsvp.updatedAt > linked.updatedAt) {
        await prisma.guestLedgerEntry.update({ where: { id: linked.id }, data: fields });
      }
      continue;
    }
    // 직접 추가했거나 CSV로 올린 같은 번호의 하객이 있으면 그 줄에 응답을 잇는다.
    const manual = rsvp.phone ? unlinked.find((entry) => sameGuestPhone(entry.phone, rsvp.phone)) : undefined;
    if (manual) {
      unlinked.splice(unlinked.indexOf(manual), 1);
      await prisma.guestLedgerEntry.update({ where: { id: manual.id }, data: { ...fields, rsvpId: rsvp.id } });
    } else {
      creates.push({ ...fields, invitationProjectId, rsvpId: rsvp.id });
    }
  }
  if (creates.length) {
    await prisma.guestLedgerEntry.createMany({ data: creates, skipDuplicates: true });
  }
}

export async function getLedgerEntries(invitationProjectId: string) {
  await syncLedgerFromRsvps(invitationProjectId);
  return prisma.guestLedgerEntry.findMany({
    where: { invitationProjectId, deletedAt: null },
    orderBy: [{ createdAt: "asc" }],
    include: { rsvp: { select: { attendance: true, guestCount: true, childCount: true } } }
  });
}
