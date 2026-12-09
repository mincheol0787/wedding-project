import { notFound } from "next/navigation";
import { GuestPhotoUpload } from "@/components/invitation/public/guest-photo-upload";
import { findGuestPhotoInvitation } from "@/server/invitations/guest-photos";

export const dynamic = "force-dynamic";

export default async function GuestPhotoPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeURIComponent((await params).slug).trim();
  const invitation = await findGuestPhotoInvitation(slug);
  if (!invitation) notFound();

  return (
    <main className="min-h-screen bg-[#f7f1ec] px-5 py-10">
      <section className="mx-auto max-w-md rounded-md bg-white p-6 text-center shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">Share Your Moments</p>
        <h1 className="mt-3 font-serif text-2xl font-semibold text-ink">
          {invitation.weddingProject.groomName} & {invitation.weddingProject.brideName}
        </h1>
        <p className="mt-3 text-sm leading-6 text-ink/65">
          오늘 찍은 사진을 두 사람에게 보내 주세요. 올린 사진은 신랑·신부만 볼 수 있어요.
        </p>
        <GuestPhotoUpload slug={slug} />
      </section>
    </main>
  );
}
