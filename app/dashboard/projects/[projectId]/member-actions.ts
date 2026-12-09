"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { removeProjectCollaborator, setProjectInviteToken } from "@/server/projects/members";

export type MemberActionState = { error?: string };

async function requireUserId() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user.id;
}

export async function setInviteLinkAction(projectId: string, enabled: boolean): Promise<MemberActionState> {
  const ok = await setProjectInviteToken(await requireUserId(), projectId, enabled);
  if (!ok) return { error: "작업을 만든 사람만 초대 링크를 바꿀 수 있어요." };
  revalidatePath(`/dashboard/projects/${projectId}`);
  return {};
}

export async function removeCollaboratorAction(projectId: string, memberId: string): Promise<MemberActionState> {
  const ok = await removeProjectCollaborator(await requireUserId(), projectId, memberId);
  if (!ok) return { error: "내보내지 못했어요. 새로고침 후 다시 시도해 주세요." };
  revalidatePath(`/dashboard/projects/${projectId}`);
  return {};
}
