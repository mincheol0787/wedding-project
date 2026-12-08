"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { parseKstDateTime } from "@/lib/time";
import { guaranteeSettingsSchema } from "@/lib/invitation/guarantee";
import { findLedgerInvitation } from "@/server/invitations/ledger";

export type GuaranteeState = { error?: string; message?: string };

const DAY_MS = 24 * 60 * 60 * 1000;

export async function saveGuaranteeAction(projectId: string, _: GuaranteeState, formData: FormData): Promise<GuaranteeState> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const invitation = await findLedgerInvitation(projectId, session.user.id);
  if (!invitation) return { error: "보증인원을 바꿀 수 있는 권한이 없습니다." };

  const field = (key: string) => formData.get(key)?.toString().replace(/,/g, "").trim() || undefined;
  const parsed = guaranteeSettingsSchema.safeParse({
    mealPrice: field("mealPrice"),
    childMealPrice: field("childMealPrice"),
    invitedGroom: field("invitedGroom"),
    invitedBride: field("invitedBride"),
    noReplyRate: field("noReplyRate"),
    undecidedRate: field("undecidedRate"),
    guarantee: field("guarantee"),
    deadline: field("deadline") ?? ""
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "입력값을 확인해 주세요." };

  const deadlineAt = parsed.data.deadline ? parseKstDateTime(`${parsed.data.deadline}T09:00`) : null;
  if (parsed.data.deadline && !deadlineAt) return { error: "마감일을 다시 확인해 주세요." };

  // 앱이 만든 두 일정만 이름표(systemKey)로 찾아 옮기거나 지운다. 사용자가 만든 일정은 건드리지 않는다.
  const events = deadlineAt
    ? [
        { systemKey: "guarantee-deadline", title: "보증인원 확정 마감", category: "VENUE" as const, startsAt: deadlineAt },
        {
          systemKey: "guarantee-check",
          title: "보증인원 최종 확인",
          category: "TODO" as const,
          startsAt: new Date(deadlineAt.getTime() - 7 * DAY_MS)
        }
      ]
    : [];

  await prisma.$transaction(async (tx) => {
    await tx.invitationProject.update({ where: { id: invitation.id }, data: { guaranteeSettings: parsed.data } });
    if (!deadlineAt) {
      await tx.projectScheduleEvent.deleteMany({
        where: { weddingProjectId: projectId, systemKey: { in: ["guarantee-deadline", "guarantee-check"] } }
      });
      return;
    }
    for (const event of events) {
      await tx.projectScheduleEvent.upsert({
        where: { weddingProjectId_systemKey: { weddingProjectId: projectId, systemKey: event.systemKey } },
        create: { ...event, weddingProjectId: projectId, isAllDay: true },
        update: { title: event.title, category: event.category, startsAt: event.startsAt, isAllDay: true, deletedAt: null }
      });
    }
  });

  revalidatePath(`/dashboard/projects/${projectId}`);
  revalidatePath(`/dashboard/projects/${projectId}/invitation/guarantee`);
  return { message: deadlineAt ? "저장했고, 일정판에 마감 일정을 넣었습니다." : "저장했습니다." };
}
