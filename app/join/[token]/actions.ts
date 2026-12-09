"use server";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { joinProjectByInviteToken } from "@/server/projects/members";

export async function joinProjectAction(token: string) {
  const session = await auth();
  if (!session?.user?.id) redirect(`/login?callbackUrl=${encodeURIComponent(`/join/${token}`)}`);

  const projectId = await joinProjectByInviteToken(session.user.id, token);
  redirect(projectId ? `/dashboard/projects/${projectId}` : `/join/${token}`);
}
