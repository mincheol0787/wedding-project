import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/auth";
import { InvitationEditor } from "@/components/invitation/editor/invitation-editor";
import { InvitationResponseCenter } from "@/components/invitation/editor/invitation-response-center";
import { env } from "@/lib/env";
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
  const publicUrl = invitation.status === "PUBLISHED" ? `${env.APP_PUBLIC_URL}/i/${invitation.publicSlug}` : null;
  const previewUrl = `/dashboard/projects/${project.id}/invitation/preview`;

  return (
    <main className="min-h-screen bg-[#f5f7f4] px-4 pb-28 pt-8 sm:px-6 lg:pb-36 lg:pt-10">
      <section className="mx-auto max-w-[1540px]">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link className="text-sm font-medium text-ink/55 transition hover:text-rose" href={`/dashboard/projects/${project.id}`}>
            내 작업으로 돌아가기
          </Link>
          <p className="text-sm text-ink/60">
            {project.title} · {invitation.status}
          </p>
        </header>

        <InvitationEditor
          defaults={{
            status: invitation.status,
            title: invitation.title,
            groomName: project.groomName,
            brideName: project.brideName,
            groomFatherName: invitation.groomFatherName ?? "",
            groomMotherName: invitation.groomMotherName ?? "",
            brideFatherName: invitation.brideFatherName ?? "",
            brideMotherName: invitation.brideMotherName ?? "",
            contactPhoneGroom: invitation.contactPhoneGroom ?? "",
            contactPhoneBride: invitation.contactPhoneBride ?? "",
            eventDate: toDateTimeLocal(invitation.eventDate ?? project.weddingDate),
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

        <Suspense fallback={<p className="mt-8 text-sm text-ink/50">참석 응답을 불러오는 중</p>}>
          <InvitationResponses projectId={project.id} userId={session.user.id} />
        </Suspense>
      </section>
    </main>
  );
}

async function InvitationResponses({ projectId, userId }: { projectId: string; userId: string }) {
  const responseDashboard = await getInvitationResponseDashboard(userId, projectId);

  if (!responseDashboard) {
    return null;
  }

  return <InvitationResponseCenter data={responseDashboard} projectId={projectId} />;
}

function toDateTimeLocal(date: Date | null) {
  if (!date) {
    return "";
  }

  const offset = date.getTimezoneOffset() * 60 * 1000;
  const local = new Date(date.getTime() - offset);
  return local.toISOString().slice(0, 16);
}
