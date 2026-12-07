import Image from "next/image";
import Link from "next/link";
import { auth } from "@/auth";
import { FloatingLandingCta } from "@/components/landing/floating-landing-cta";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { AppTopNav } from "@/components/layout/app-top-nav";

const features = [
  {
    title: "모바일 청첩장",
    description: "템플릿, 섹션 순서, 지도, 참석 여부, 방명록까지 한 화면에서 정리합니다."
  },
  {
    title: "하객 응답 관리",
    description: "참석 여부, 식사, 방명록, 연락처를 한곳에서 확인하고 정리합니다."
  },
  {
    title: "일정 관리",
    description: "예식 준비 일정을 캘린더로 관리하고 가까운 일정을 바로 확인합니다."
  }
];

const featureSteps = [
  ["01", "작업 시작", "신랑, 신부, 예식일만 입력하면 청첩장 제작 화면이 열립니다."],
  ["02", "초대장 편집", "사진, 문구, 지도, 계좌, 섹션 순서를 원하는 흐름으로 맞춥니다."],
  ["03", "응답 관리", "참석 여부와 방명록을 확인하고 예식 준비 일정과 함께 관리합니다."]
];

export default async function HomePage() {
  const session = await auth();
  const isAuthenticated = Boolean(session?.user?.id);
  const userName = session?.user?.name ?? session?.user?.email;

  const primaryCta = isAuthenticated
    ? { href: "/dashboard", label: "내 작업 보기" }
    : { href: "/login", label: "무료로 시작하기" };
  const secondaryCta = isAuthenticated
    ? { href: "/dashboard/projects/new", label: "새 청첩장 만들기" }
    : { href: "/login", label: "로그인" };
  const tertiaryCta = isAuthenticated
    ? { href: "/dashboard", label: "청첩장 편집하기" }
    : { href: "/i/sample", label: "샘플 보기" };

  return (
    <>
      <AppTopNav
        isAdmin={session?.user?.role === "ADMIN"}
        userName={userName}
      />
      <main className="min-h-screen bg-[#f4f7f5] text-ink">
        <section className="relative min-h-[78vh] overflow-hidden bg-ink lg:min-h-[calc(100vh-128px)]">
          <Image
            alt="야외 웨딩 세리머니 좌석"
            className="object-cover"
            fill
            priority
            sizes="100vw"
            src="https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1800&q=82"
          />
          <div className="absolute inset-0 bg-black/38" />
          <div className="relative mx-auto flex min-h-[78vh] max-w-7xl items-center px-6 py-16 lg:min-h-[calc(100vh-128px)]">
            <div className="max-w-3xl border-l border-white/24 pl-6 text-white" data-reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-white/74">
                Wedding SaaS Studio
              </p>
              <h1 className="mt-6 text-5xl font-semibold leading-[1.02] md:text-7xl">
                Love becomes
                <br />
                a letter
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-8 text-white/84 md:text-lg">
                모바일 청첩장, 참석 응답, 일정 관리를 한 흐름으로 연결해 예비부부의 준비 시간을 더 차분하게 만듭니다.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  className="rounded-md bg-white px-6 py-3 text-sm font-medium text-ink transition hover:bg-[#edf2ef]"
                  href={primaryCta.href}
                >
                  {primaryCta.label}
                </Link>
                <Link
                  className="rounded-md border border-white/38 px-6 py-3 text-sm font-medium text-white transition hover:bg-white/10"
                  href={tertiaryCta.href}
                >
                  {tertiaryCta.label}
                </Link>
              </div>
            </div>
          </div>
          <a
            className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-xs font-semibold uppercase tracking-[0.24em] text-white/70 md:block"
            href="#service"
          >
            Scroll down
          </a>
        </section>

        <section className="px-6 py-14" id="film">
          <div className="mx-auto max-w-4xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-rose">Sample film</p>
            <h2 className="mt-3 text-3xl font-semibold text-ink">샘플 식전영상 3편</h2>
            <p className="mt-3 text-sm leading-7 text-ink/65">
              사진 6장이 각 배경 위에 앉습니다. 45초. 재생 버튼을 누르면 바로 나옵니다. 반주는 그 곡이 아니라, 같은 분위기로 만든 짧은 음악입니다.
            </p>
            <div className="mt-8 grid gap-8">
              <article>
                <h3 className="text-xl font-semibold text-ink">처음 든 마음</h3>
                <p className="mt-1 text-sm text-ink/60">밝은 편지지. 사랑인가 봐처럼 낮고 가벼운 쪽.</p>
                <video className="mt-3 aspect-video w-full rounded-md bg-[#241c18]" controls playsInline poster="/film/love.png" preload="metadata" src="/film/love.mp4" />
              </article>
              <article>
                <h3 className="text-xl font-semibold text-ink">작은 상자</h3>
                <p className="mt-1 text-sm text-ink/60">리본이 사진 위를 지나는 상자. 선물처럼 따뜻한 쪽.</p>
                <video className="mt-3 aspect-video w-full rounded-md bg-[#241c18]" controls playsInline poster="/film/gift.png" preload="metadata" src="/film/gift.mp4" />
              </article>
              <article>
                <h3 className="text-xl font-semibold text-ink">같은 밤</h3>
                <p className="mt-1 text-sm text-ink/60">별이 있는 밤하늘 창. 우주를 건너처럼 어두운 쪽.</p>
                <video className="mt-3 aspect-video w-full rounded-md bg-[#241c18]" controls playsInline poster="/film/night.png" preload="metadata" src="/film/night.mp4" />
              </article>
            </div>
          </div>
        </section>

        <section className="px-6 py-20" id="service">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
              <div data-reveal>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-rose">
                  Service
                </p>
                <h2 className="mt-4 text-4xl font-semibold leading-tight text-ink">
                  준비할 것은 많아도
                  <br />
                  화면은 단순해야 합니다
                </h2>
                <p className="mt-5 text-base leading-8 text-ink/66">
                  MVP는 청첩장 제작과 예식 운영 흐름을 빠르게 만드는 데 집중합니다. 청첩장 정보, 사진, 지도, 참석 여부, 방명록 데이터를 하나의 작업 흐름으로 묶어 관리합니다.
                </p>
              </div>
              <div className="grid gap-4 md:grid-cols-3" data-reveal>
                {features.map((item) => (
                  <article
                    className="rounded-md border border-ink/10 bg-white p-5 shadow-[0_14px_44px_rgba(36,36,36,0.05)]"
                    key={item.title}
                  >
                    <p className="text-lg font-semibold text-ink">{item.title}</p>
                    <p className="mt-4 text-sm leading-7 text-ink/62">{item.description}</p>
                  </article>
                ))}
              </div>
            </div>

            <div className="mt-14 grid gap-4 lg:grid-cols-3">
              {featureSteps.map(([step, title, description]) => (
                <article
                  className="rounded-md border border-ink/10 bg-[#fbfcfb] p-6"
                  data-reveal
                  key={step}
                >
                  <p className="text-sm font-semibold text-rose">{step}</p>
                  <h3 className="mt-5 text-2xl font-semibold text-ink">{title}</h3>
                  <p className="mt-4 text-sm leading-7 text-ink/62">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-white px-6 py-20">
          <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
            <div data-reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sage">
                Editor
              </p>
              <h2 className="mt-4 text-4xl font-semibold leading-tight text-ink">
                왼쪽에서는 미리보고
                <br />
                오른쪽에서는 바로 편집합니다
              </h2>
              <p className="mt-5 text-base leading-8 text-ink/66">
                템플릿, 문구, 사진, 오시는 길, 마음 전하실 곳까지 저장 전 미리보기로 확인합니다. 사용자는 화면을 오가며 기다리지 않아도 됩니다.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  className="rounded-md bg-ink px-5 py-3 text-sm font-medium text-white transition hover:bg-ink/88"
                  href={primaryCta.href}
                >
                  {primaryCta.label}
                </Link>
                <Link
                  className="rounded-md border border-ink/15 px-5 py-3 text-sm font-medium text-ink transition hover:bg-[#f4f7f5]"
                  href="/support"
                >
                  고객센터 보기
                </Link>
              </div>
            </div>
            <div
              className="grid gap-4 rounded-md border border-ink/10 bg-[#eef3ee] p-4 shadow-[0_22px_70px_rgba(36,36,36,0.08)] md:grid-cols-[0.72fr_1fr]"
              data-reveal
            >
              <div className="relative min-h-[520px] overflow-hidden rounded-md bg-ink">
                <Image
                  alt="모바일 청첩장 커버 미리보기"
                  className="object-cover"
                  fill
                  sizes="(min-width: 1024px) 360px, 100vw"
                  src="https://images.unsplash.com/photo-1529636798458-92182e662485?auto=format&fit=crop&w=900&q=82"
                />
                <div className="absolute inset-0 bg-black/24" />
                <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 text-center text-white">
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-white/76">
                    Our wedding day
                  </p>
                  <p className="mt-5 text-4xl font-semibold leading-tight">민수 & 서연</p>
                </div>
              </div>
              <div className="grid gap-3 rounded-md bg-white p-5">
                {[
                  "커버 문구와 색상",
                  "부모님 성함",
                  "장소 검색과 지도",
                  "섹션 순서 변경",
                  "방명록과 참석 여부"
                ].map((item) => (
                  <div className="rounded-md border border-ink/10 px-4 py-3" key={item}>
                    <p className="text-sm font-medium text-ink">{item}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#edf2ef] px-6 py-20">
          <div className="mx-auto grid max-w-7xl gap-4 md:grid-cols-3">
            {[
              ["카카오톡 카드", "링크를 붙이면 이름, 날짜, 장소가 미리보기로 나갑니다."],
              ["길찾기", "카카오, 네이버 지도, 티맵과 캘린더 담기를 청첩장에서 엽니다."],
              ["참석 인원", "성인·아동·식사를 받고, 같은 연락처는 한 명으로 갱신합니다."]
            ].map(([title, description]) => (
              <article className="rounded-md border border-ink/10 bg-white p-6" key={title}>
                <h2 className="text-2xl font-semibold text-ink">{title}</h2>
                <p className="mt-3 text-sm leading-7 text-ink/65">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="px-6 py-20">
          <div className="mx-auto max-w-5xl text-center" data-reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-rose">CTA</p>
            <h2 className="mt-4 text-4xl font-semibold leading-tight text-ink">
              지금 필요한 것은
              <br />
              더 많은 도구가 아니라 더 쉬운 흐름입니다
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-ink/66">
              첫 작업을 만들고, 청첩장과 참석 응답을 같은 데이터 위에서 이어서 준비해보세요.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                className="rounded-md bg-ink px-6 py-3 text-sm font-medium text-white transition hover:bg-ink/88"
                href={primaryCta.href}
              >
                {primaryCta.label}
              </Link>
              <Link
                className="rounded-md border border-ink/15 bg-white px-6 py-3 text-sm font-medium text-ink transition hover:bg-[#edf2ef]"
                href={secondaryCta.href}
              >
                {secondaryCta.label}
              </Link>
              <Link
                className="rounded-md border border-ink/15 bg-white px-6 py-3 text-sm font-medium text-ink transition hover:bg-[#edf2ef]"
                href={tertiaryCta.href}
              >
                {tertiaryCta.label}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink/10 bg-white px-6 py-10">
        <div className="mx-auto grid max-w-7xl gap-6 text-sm text-ink/58 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="text-lg font-semibold text-ink">MC Page</p>
            <p className="mt-2">모바일 청첩장과 예식 준비를 함께 관리하는 웨딩 제작 SaaS</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Link href="/support">고객센터</Link>
            <Link href="/i/sample">샘플 보기</Link>
            <Link href="/dashboard">내 작업</Link>
          </div>
        </div>
      </footer>

      <FloatingLandingCta isAuthenticated={isAuthenticated} />
      <LandingReveal />
    </>
  );
}
