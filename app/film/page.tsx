import Link from "next/link";
import { auth } from "@/auth";
import { AppTopNav } from "@/components/layout/app-top-nav";

export default async function FilmSamplePage() {
  const session = await auth();

  return (
    <>
      <AppTopNav isAdmin={session?.user?.role === "ADMIN"} userName={session?.user?.name ?? session?.user?.email} />
      <main className="min-h-screen bg-[#f4f7f5] px-4 py-8 text-ink sm:px-6">
        <section className="mx-auto max-w-4xl">
          <Link className="text-sm font-medium text-ink/55" href="/">
            첫 화면으로
          </Link>
          <h1 className="mt-6 text-3xl font-semibold sm:text-4xl">샘플 식전영상</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-ink/65">
            그려진 카드 틀 안에 웨딩 사진을 맞춘 18초 영상입니다. 재생 버튼을 누르면 바로 보입니다.
          </p>
          <video
            className="mt-6 aspect-video w-full rounded-md bg-[#241c18]"
            controls
            playsInline
            poster="/film/poster.png"
            preload="metadata"
            src="/film/sample.mp4"
          />
          <p className="mt-4 text-sm text-ink/55">
            파일이 필요하면{" "}
            <a className="font-medium text-ink underline" href="/film/sample.mp4" download>
              영상 받기
            </a>
            를 누르세요.
          </p>
        </section>
      </main>
    </>
  );
}
