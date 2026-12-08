import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { GuestLedger } from "@/components/invitation/editor/guest-ledger";
import { env } from "@/lib/env";
import { findLedgerInvitation, getLedgerEntries } from "@/server/invitations/ledger";

export const dynamic = "force-dynamic";

export default async function GuestLedgerPage({ params }: { params: Promise<{ projectId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { projectId } = await params;
  const invitation = await findLedgerInvitation(projectId, session.user.id);
  // 보기 전용 멤버나 남의 작업이면 장부가 있다는 사실도 드러내지 않는다.
  if (!invitation) notFound();

  const entries = await getLedgerEntries(invitation.id);

  return (
    <main className="min-h-screen bg-[#f5f7f4] px-4 pb-28 pt-8 sm:px-6">
      <section className="mx-auto grid max-w-[1180px] gap-6">
        <header className="rounded-md border border-ink/10 bg-white px-5 py-5">
          <Link className="text-sm font-medium text-ink/55 hover:text-rose" href={`/dashboard/projects/${projectId}/invitation`}>
            청첩장 편집으로 돌아가기
          </Link>
          <h1 className="mt-4 text-3xl font-semibold text-ink">하객 장부</h1>
          <p className="mt-2 text-sm leading-6 text-ink/62">
            {invitation.projectTitle} · 참석 응답이 자동으로 들어오고, 축의금과 감사 연락을 함께 적습니다. 소유자와 편집자만 볼 수
            있어요.
          </p>
        </header>
        <GuestLedger
          entries={entries.map((entry) => ({
            id: entry.id,
            name: entry.name,
            phone: entry.phone,
            side: entry.side,
            relation: entry.relation,
            amount: entry.amount,
            method: entry.method,
            attended: entry.attended,
            thanked: entry.thanked,
            memo: entry.memo,
            duplicateSuspect: entry.duplicateSuspect,
            rsvp: entry.rsvp
          }))}
          projectId={projectId}
          thanksUrl={`${env.APP_PUBLIC_URL ?? ""}/i/${invitation.publicSlug}`}
        />
      </section>
    </main>
  );
}
