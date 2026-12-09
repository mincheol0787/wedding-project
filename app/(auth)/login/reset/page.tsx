import { AppTopNav } from "@/components/layout/app-top-nav";
import { PasswordResetRequestForm } from "@/components/auth/password-reset-forms";

export default function PasswordResetRequestPage() {
  return (
    <>
      <AppTopNav />
      <main className="min-h-screen bg-porcelain px-6 py-10">
        <section className="mx-auto max-w-md rounded-md border border-ink/10 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-semibold text-ink">비밀번호 재설정</h1>
          <p className="mb-6 mt-2 text-sm leading-6 text-ink/60">가입한 이메일로 새 비밀번호를 정하는 링크를 보내 드려요.</p>
          <PasswordResetRequestForm />
        </section>
      </main>
    </>
  );
}
