import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { GuaranteeCalculator } from "@/components/invitation/editor/guarantee-calculator";
import { prisma } from "@/lib/prisma";
import { parseGuaranteeSettings, rsvpCounts } from "@/lib/invitation/guarantee";
import { findLedgerInvitation } from "@/server/invitations/ledger";

export const dynamic = "force-dynamic";

export default async function GuaranteePage({ params }: { params: Promise<{ projectId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { projectId } = await params;
  const invitation = await findLedgerInvitation(projectId, session.user.id);
  if (!invitation) notFound();

  const [record, rsvps] = await Promise.all([
    prisma.invitationProject.findUnique({ where: { id: invitation.id }, select: { guaranteeSettings: true } }),
    prisma.rSVP.findMany({
      where: { invitationProjectId: invitation.id, deletedAt: null },
      select: { attendance: true, guestCount: true, childCount: true }
    })
  ]);

  return (
    <main className="min-h-screen bg-[#f5f7f4] px-4 pb-28 pt-8 sm:px-6">
      <section className="mx-auto grid max-w-[960px] gap-6">
        <header className="rounded-md border border-ink/10 bg-white px-5 py-5">
          <Link className="text-sm font-medium text-ink/55 hover:text-rose" href={`/dashboard/projects/${projectId}/invitation`}>
            청첩장 편집으로 돌아가기
          </Link>
          <h1 className="mt-4 text-3xl font-semibold text-ink">보증인원</h1>
          <p className="mt-2 text-sm leading-6 text-ink/62">
            참석 응답과 초대 예정 인원으로 예상 하객 수와 식대를 계산합니다. 보증인원을 추천하지는 않아요. 예식장 계약 조건을
            보고 직접 정해 주세요.
          </p>
        </header>
        <GuaranteeCalculator
          counts={rsvpCounts(rsvps)}
          projectId={projectId}
          settings={parseGuaranteeSettings(record?.guaranteeSettings)}
        />
      </section>
    </main>
  );
}
