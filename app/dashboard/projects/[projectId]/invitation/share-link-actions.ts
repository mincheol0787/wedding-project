"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { createPublicSlug, publicSlugError } from "@/lib/slug";
import { SHARE_LINK_MAX, guestSides, shareLinkOverridesSchema } from "@/lib/invitation/share-links";
import { findOwnedInvitation } from "@/server/invitations/access";
import { isPublicSlugTaken } from "@/server/invitations/slug-taken";

export type ShareLinkState = { error?: string; message?: string };

const linkSchema = z.object({
  label: z.string().trim().min(1, "링크 이름을 입력해 주세요.").max(40, "링크 이름은 40자까지입니다."),
  side: z.enum(guestSides),
  slug: z.string().trim().toLowerCase(),
  enabled: z.boolean()
});

export async function saveShareLinkAction(
  projectId: string,
  _: ShareLinkState,
  formData: FormData
): Promise<ShareLinkState> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const project = await findOwnedInvitation(projectId, session.user.id);
  const invitation = project?.invitationProject;
  if (!invitation) return { error: "청첩장을 찾을 수 없습니다." };

  const linkId = formData.get("linkId")?.toString() || undefined;
  const existing = linkId
    ? await prisma.invitationShareLink.findFirst({ where: { id: linkId, invitationProjectId: invitation.id } })
    : null;
  if (linkId && !existing) return { error: "공유 링크를 찾을 수 없습니다." };

  const revalidate = (slugs: string[]) => {
    revalidatePath(`/dashboard/projects/${projectId}/invitation`);
    slugs.forEach((slug) => revalidatePath(`/i/${slug}`));
  };

  if (existing && formData.get("intent") === "delete") {
    await prisma.invitationShareLink.delete({ where: { id: existing.id } });
    revalidate([existing.slug]);
    return { message: "링크를 지웠습니다. 이 링크로 받은 응답은 그대로 남습니다." };
  }

  if (!existing) {
    const count = await prisma.invitationShareLink.count({ where: { invitationProjectId: invitation.id } });
    if (count >= SHARE_LINK_MAX) return { error: `추가 링크는 ${SHARE_LINK_MAX}개까지 만들 수 있습니다.` };
  }

  const parsed = linkSchema.safeParse({
    label: formData.get("label") ?? "",
    side: formData.get("side") ?? "UNKNOWN",
    slug: formData.get("slug")?.toString() || existing?.slug || createPublicSlug(),
    enabled: existing ? formData.get("enabled") === "on" : true
  });
  const overrides = shareLinkOverridesSchema.safeParse({
    nameOrder: formData.get("nameOrder") ?? undefined,
    greeting: formData.get("greeting") ?? undefined,
    emphasizeParents: formData.get("emphasizeParents") === "on",
    accounts: formData.get("accounts") ?? undefined,
    coverImageId: formData.get("coverImageId") ?? undefined,
    shareTitle: formData.get("shareTitle") ?? undefined,
    shareDescription: formData.get("shareDescription") ?? undefined
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "입력값을 확인해 주세요." };
  if (!overrides.success) return { error: overrides.error.issues[0]?.message ?? "입력값을 확인해 주세요." };

  const { slug } = parsed.data;
  if (slug !== existing?.slug) {
    const slugError = publicSlugError(slug);
    if (slugError) return { error: slugError };
    if (await isPublicSlugTaken(slug, invitation.id, existing?.id)) {
      return { error: "이미 사용 중인 주소입니다. 다른 주소를 입력해 주세요." };
    }
  }

  const data = { ...parsed.data, overrides: overrides.data };
  if (existing) {
    await prisma.invitationShareLink.update({ where: { id: existing.id }, data });
    revalidate([existing.slug, slug]);
    return { message: "링크를 저장했습니다." };
  }

  await prisma.invitationShareLink.create({ data: { ...data, invitationProjectId: invitation.id } });
  revalidate([slug]);
  return { message: "링크를 만들었습니다." };
}
