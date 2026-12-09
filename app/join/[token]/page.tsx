import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AppTopNav } from "@/components/layout/app-top-nav";
import { findProjectByInviteToken } from "@/server/projects/members";
import { joinProjectAction } from "./actions";

export default async function JoinProjectPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/join/${token}`)}`);
  }

  const project = await findProjectByInviteToken(token);

  return (
    <>
      <AppTopNav />
      <main className="min-h-screen bg-porcelain px-6 py-10">
        <section className="mx-auto max-w-md rounded-md border border-ink/10 bg-white p-6 shadow-sm">
          {project ? (
            <>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose">Invitation</p>
              <h1 className="mt-2 text-2xl font-semibold text-ink">{project.title}</h1>
              <p className="mt-2 text-sm text-ink/60">
                {project.groomName} · {project.brideName}
              </p>
              <p className="mt-4 text-sm leading-6 text-ink/70">
                편집자로 참여하면 이 작업의 모바일 청첩장과 준비 일정을 함께 수정할 수 있어요.
              </p>
              <form action={joinProjectAction.bind(null, token)} className="mt-6">
                <button className="w-full rounded-md bg-ink px-4 py-3 text-sm font-medium text-white" type="submit">
                  편집자로 참여하기
                </button>
              </form>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-semibold text-ink">초대 링크를 쓸 수 없어요</h1>
              <p className="mt-3 text-sm leading-6 text-ink/70">
                링크가 꺼졌거나 새 링크로 바뀌었어요. 초대한 분께 새 링크를 받아 주세요.
              </p>
              <Link className="mt-6 inline-block text-sm font-medium text-rose" href="/dashboard">
                내 작업으로 가기
              </Link>
            </>
          )}
        </section>
      </main>
    </>
  );
}
