import Link from "next/link";
import { auth } from "@/auth";
import { AppTopNav } from "@/components/layout/app-top-nav";

const films = [
  {
    title: "처음 든 마음",
    text: "밝은 편지지 위에 폴라로이드가 앉습니다. 사랑인가 봐처럼 낮고 가벼운 쪽입니다.",
    src: "/film/love.mp4",
    poster: "/film/love.png"
  },
  {
    title: "작은 상자",
    text: "크라프트 상자 안에서 사진이 바뀌고, 리본은 사진 위에 남아 있습니다. 선물처럼 따뜻한 쪽입니다.",
    src: "/film/gift.mp4",
    poster: "/film/gift.png"
  },
  {
    title: "같은 밤",
    text: "밤하늘 창 안으로 사진이 들어옵니다. 우주를 건너처럼 어두운 쪽입니다.",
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
            한 편에 사진 6장, 길이는 45초입니다. 김세정, 멜로망스, 백예린의 음원은 저작권 때문에 넣지 않았고, 각 분위기에 맞춘 짧은 반주만 들립니다. 아로하와 선물은 둘 다 잔잔해서, 이번엔 상자 한 편으로 모았습니다.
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
