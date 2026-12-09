import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { InvitationEditor } from "@/components/invitation/editor/invitation-editor";
import { InvitationResponseCenter } from "@/components/invitation/editor/invitation-response-center";
import { ShareLinksPanel } from "@/components/invitation/editor/share-links-panel";
import { LockPanel } from "@/components/invitation/editor/lock-panel";
import { parseShareLinkOverrides } from "@/lib/invitation/share-links";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { toKstDateTimeLocal } from "@/lib/time";
import {
  getInvitationEditorProject,
  getInvitationResponseDashboard
} from "@/server/invitations/service";

type InvitationEditorPageProps = {
  params: Promise<{
    projectId: string;
  }>;
};

export default async function InvitationEditorPage({ params }: InvitationEditorPageProps) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const { projectId } = await params;
  const project = await getInvitationEditorProject(session.user.id, projectId);

  if (!project) {
    notFound();
  }

  const invitation = project.invitationProject;
  const responseDashboard = await getInvitationResponseDashboard(session.user.id, projectId);
  const publicUrl = invitation.status === "PUBLISHED" ? `${env.APP_PUBLIC_URL}/i/${invitation.publicSlug}` : null;
  const previewUrl = `/dashboard/projects/${project.id}/invitation/preview`;
  const shareLinks = await prisma.invitationShareLink.findMany({
    where: { invitationProjectId: invitation.id },
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { rsvps: { where: { deletedAt: null } } } } }
  });

  return (
    <main className="min-h-screen bg-[#f5f7f4] px-4 pb-28 pt-8 sm:px-6 lg:pb-36 lg:pt-10">
      <section className="mx-auto max-w-[1540px]">
        <header className="mb-8 grid gap-6 rounded-md border border-ink/10 bg-white px-5 py-5 shadow-[0_18px_60px_rgba(36,36,36,0.05)] md:grid-cols-[1fr_auto] md:items-end lg:px-7 lg:py-6">
          <div>
            <Link className="text-sm font-medium text-ink/55 transition hover:text-rose" href={`/dashboard/projects/${project.id}`}>
              내 작업으로 돌아가기
            </Link>
            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-sage">
              Mobile Invitation
            </p>
            <h1 className="mt-3 text-3xl font-semibold leading-tight text-ink md:text-5xl">
              청첩장 내용을 다듬는 곳
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-7 text-ink/62">
              미리보기로 실제 화면을 확인하면서 문구와 사진, 장소, 화면 순서를 수정합니다.
            </p>
          </div>
          <div className="rounded-md border border-ink/10 bg-[#f8faf8] px-5 py-4 text-sm text-ink/65">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose">Work</p>
            <p className="mt-2 font-medium text-ink">{project.title}</p>
            <p className="mt-1">청첩장 상태: {invitation.status === "PUBLISHED" ? "공개 중" : "공개 전"}</p>
          </div>
        </header>

        <InvitationEditor
          defaults={{
            status: invitation.status,
            publicSlug: invitation.publicSlug,
            title: invitation.title,
            groomName: project.groomName,
            brideName: project.brideName,
            groomFatherName: invitation.groomFatherName ?? "",
            groomMotherName: invitation.groomMotherName ?? "",
            brideFatherName: invitation.brideFatherName ?? "",
            brideMotherName: invitation.brideMotherName ?? "",
            contactPhoneGroom: invitation.contactPhoneGroom ?? "",
            contactPhoneBride: invitation.contactPhoneBride ?? "",
            eventDate: toKstDateTimeLocal(invitation.eventDate ?? project.weddingDate),
            venueName: invitation.venueName ?? project.venueName ?? "",
            venueAddress: invitation.venueAddress ?? project.venueAddress ?? "",
            venueDetail: invitation.venueDetail ?? "",
            greeting: invitation.greeting ?? "",
            mapProvider: invitation.mapProvider ?? "kakao",
            mapLat: invitation.mapLat?.toString() ?? "",
            mapLng: invitation.mapLng?.toString() ?? "",
            gallery: invitation.parsedGallery,
            config: invitation.parsedConfig
          }}
          previewUrl={previewUrl}
          projectId={project.id}
          publicUrl={publicUrl}
        />

        <ShareLinksPanel
          baseUrl={env.APP_PUBLIC_URL ?? ""}
          isPublished={invitation.status === "PUBLISHED"}
          links={shareLinks.map((link) => ({
            id: link.id,
            label: link.label,
            side: link.side,
            slug: link.slug,
            enabled: link.enabled,
            overrides: parseShareLinkOverrides(link.overrides),
            rsvpCount: link._count.rsvps
          }))}
          photos={invitation.parsedGallery.map((photo, index) => ({
            id: photo.id,
            label: `${index + 1}번 사진${photo.alt ? ` · ${photo.alt}` : ""}`
          }))}
          projectId={project.id}
        />

        <LockPanel locked={Boolean(invitation.accessPasswordHash)} projectId={project.id} />

        {responseDashboard ? (
          <InvitationResponseCenter data={responseDashboard} projectId={project.id} />
        ) : null}
      </section>
    </main>
  );
}


