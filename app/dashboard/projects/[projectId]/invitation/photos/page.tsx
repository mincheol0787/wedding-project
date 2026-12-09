import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { auth } from "@/auth";
import { GuestPhotoGrid } from "@/components/invitation/editor/guest-photo-grid";
import { env } from "@/lib/env";
import { GUEST_PHOTO_MAX } from "@/lib/invitation/guest-photos";
import { parseInvitationConfig } from "@/lib/invitation/types";
import { prisma } from "@/lib/prisma";
import { findLedgerInvitation } from "@/server/invitations/ledger";

export const dynamic = "force-dynamic";

export default async function GuestPhotosPage({ params }: { params: Promise<{ projectId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { projectId } = await params;
  const invitation = await findLedgerInvitation(projectId, session.user.id);
  if (!invitation) notFound();

  const [record, photos] = await Promise.all([
    prisma.invitationProject.findUnique({ where: { id: invitation.id }, select: { status: true, config: true } }),
    prisma.guestPhoto.findMany({
      where: { invitationProjectId: invitation.id, deletedAt: null },
      orderBy: { createdAt: "desc" },
      select: { id: true, url: true, guestName: true, createdAt: true }
    })
  ]);
  const enabled = parseInvitationConfig(record?.config).guestPhotos;
  const published = record?.status === "PUBLISHED";
  const uploadUrl = `${env.APP_PUBLIC_URL ?? ""}/i/${invitation.publicSlug}/photos`;
  const qrPng = await QRCode.toDataURL(uploadUrl, { width: 1024, margin: 2 });

  return (
    <main className="min-h-screen bg-[#f5f7f4] px-4 pb-28 pt-8 sm:px-6">
      <section className="mx-auto grid max-w-[1180px] gap-6">
        <header className="rounded-md border border-ink/10 bg-white px-5 py-5">
          <Link className="text-sm font-medium text-ink/55 hover:text-rose" href={`/dashboard/projects/${projectId}/invitation`}>
            청첩장 편집으로 돌아가기
          </Link>
          <h1 className="mt-4 text-3xl font-semibold text-ink">하객 사진</h1>
          <p className="mt-2 text-sm leading-6 text-ink/62">
            예식장에 QR을 두면 하객이 찍은 사진을 앱 설치나 로그인 없이 보내 줍니다. 받은 사진은 소유자와 편집자만 볼 수 있어요.
          </p>
        </header>

        <section className="grid gap-5 rounded-md border border-ink/10 bg-white p-5 sm:grid-cols-[220px_1fr] sm:items-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- 서버에서 만든 data URL QR */}
          <img alt="하객 사진 올리기 QR 코드" className="mx-auto w-52 rounded-md border border-ink/10" src={qrPng} />
          <div className="grid gap-3 text-sm">
            {!enabled || !published ? (
              <p className="rounded-md bg-rose/10 px-3 py-2 text-rose" role="alert">
                {!published ? "청첩장을 공개해야 하객이 사진을 올릴 수 있어요. " : ""}
                {!enabled ? "청첩장 편집의 표시 설정에서 '하객 사진 받기'를 켜 주세요." : ""}
              </p>
            ) : (
              <p className="text-sage">하객 사진을 받고 있어요. 받은 사진 {photos.length}장 (최대 {GUEST_PHOTO_MAX}장)</p>
            )}
            <p className="break-all text-ink/60">{uploadUrl}</p>
            <div className="flex flex-wrap gap-2">
              <a className="rounded-md bg-ink px-4 py-3 font-medium text-white" download="guest-photo-qr.png" href={qrPng}>
                QR 이미지 저장
              </a>
              <a className="rounded-md border border-ink/15 px-4 py-3 font-medium text-ink" href={uploadUrl} rel="noreferrer" target="_blank">
                올리기 화면 열기
              </a>
            </div>
          </div>
        </section>

        <GuestPhotoGrid
          photos={photos.map((photo) => ({ ...photo, createdAt: photo.createdAt.toISOString() }))}
          projectId={projectId}
        />
      </section>
    </main>
  );
}
