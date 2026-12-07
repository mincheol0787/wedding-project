import Link from "next/link";
import { auth } from "@/auth";
import { AppTopNav } from "@/components/layout/app-top-nav";

const films = [
  {
    title: "처음 든 마음",
    text: "제목, 꽃밭, 필름 세 칸, 폴라로이드로 넘어갑니다. 사랑인가 봐처럼 낮고 가벼운 쪽입니다.",
    src: "/film/love.mp4",
    poster: "/film/love.png"
  },
  {
    title: "작은 상자",
    text: "꽃 위 폴라로이드에서 들판 사진, 두 장 나란히, 필름으로 넘어갑니다. 선물처럼 따뜻한 쪽입니다.",
    src: "/film/gift.mp4",
    poster: "/film/gift.png"
  },
  {
    title: "같은 밤",
    text: "청첩 카드로 열고, 밤 사진과 필름을 지나 바다에서 닫습니다. 우주를 건너와 아로하처럼 잔잔한 쪽입니다.",
    src: "/film/night.mp4",
    poster: "/film/night.png"
  }
];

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
          <h1 className="mt-6 text-3xl font-semibold sm:text-4xl">샘플 식전영상 3편</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-ink/65">
            한 편은 약 1분, 화면은 1920×1080입니다. 사진이 화면을 채우고 필름과 청첩 장면으로 넘어갑니다. 김세정, 멜로망스, 조정석, 백예린의 음원과 가사는 저작권 때문에 넣지 않았고, 각 분위기의 짧은 반주만 들립니다.
          </p>
          <div className="mt-8 grid gap-10">
            {films.map((film) => (
              <article key={film.src}>
                <h2 className="text-2xl font-semibold">{film.title}</h2>
                <p className="mt-2 text-sm leading-7 text-ink/65">{film.text}</p>
                <video
                  className="mt-4 aspect-video w-full rounded-md bg-[#241c18]"
                  controls
                  playsInline
                  poster={film.poster}
                  preload="metadata"
                  src={film.src}
                />
                <p className="mt-3 text-sm text-ink/55">
                  <a className="font-medium text-ink underline" href={film.src} download>
                    영상 받기
                  </a>
                </p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
