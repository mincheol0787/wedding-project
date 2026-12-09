import Link from "next/link";
import { AppTopNav } from "@/components/layout/app-top-nav";
import { PasswordResetForm } from "@/components/auth/password-reset-forms";
import { findValidResetToken } from "@/server/auth/password-reset";

export const dynamic = "force-dynamic";

export default async function PasswordResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const valid = Boolean(await findValidResetToken(token));

  return (
    <>
      <AppTopNav />
      <main className="min-h-screen bg-porcelain px-6 py-10">
        <section className="mx-auto max-w-md rounded-md border border-ink/10 bg-white p-6 shadow-sm">
          <h1 className="mb-6 text-2xl font-semibold text-ink">새 비밀번호 정하기</h1>
          {valid ? (
            <PasswordResetForm token={token} />
          ) : (
            <p className="text-sm leading-6 text-ink/70">
              링크가 만료됐거나 이미 쓰였어요.{" "}
              <Link className="font-medium text-rose" href="/login/reset">
                다시 요청하기
              </Link>
            </p>
          )}
        </section>
      </main>
    </>
  );
}
