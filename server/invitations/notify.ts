import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { parseInvitationConfig } from "@/lib/invitation/types";
import { sendMail } from "@/server/mail";

const attendanceLabel = { ATTENDING: "참석", NOT_ATTENDING: "불참", UNDECIDED: "미정" } as const;

// 새 참석 응답을 작업 소유자·편집자에게 메일로 알린다. 응답 저장이 끝난 뒤에 부른다.
export async function notifyNewRsvp(
  invitationProjectId: string,
  rsvp: { name: string; attendance: keyof typeof attendanceLabel; guestCount: number; message: string | null }
) {
  const invitation = await prisma.invitationProject.findUnique({
    where: { id: invitationProjectId },
    select: {
      config: true,
      weddingProject: {
        select: {
          id: true,
          title: true,
          owner: { select: { email: true } },
          members: { where: { deletedAt: null, role: { in: ["OWNER", "EDITOR"] } }, select: { user: { select: { email: true } } } }
        }
      }
    }
  });
  if (!invitation || !parseInvitationConfig(invitation.config).rsvpNotify) return;

  const project = invitation.weddingProject;
  await sendMail({
    to: [project.owner.email, ...project.members.map((member) => member.user.email)],
    subject: `[${project.title}] ${rsvp.name}님이 ${attendanceLabel[rsvp.attendance]}으로 응답했어요`,
    text: [
      `${rsvp.name}님이 참석 여부를 남겼습니다.`,
      `응답: ${attendanceLabel[rsvp.attendance]}${rsvp.attendance === "ATTENDING" ? ` (${rsvp.guestCount}명)` : ""}`,
      ...(rsvp.message ? [`메시지: ${rsvp.message}`] : []),
      "",
      `응답 전체 보기: ${env.APP_PUBLIC_URL ?? ""}/dashboard/projects/${project.id}/invitation`,
      "알림을 끄려면 청첩장 편집의 표시 설정에서 '새 응답 메일 알림'을 꺼 주세요."
    ].join("\n")
  });
}
