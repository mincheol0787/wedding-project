import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { InvitationView, type InvitationViewData } from "@/components/invitation/shared/invitation-view";
import { AppTopNav } from "@/components/layout/app-top-nav";
import { createDefaultInvitationConfig } from "@/lib/invitation/types";
import { shareCard } from "@/lib/invitation/share";
import { isAfterWedding } from "@/lib/invitation/calendar";
import { thanksConfig } from "@/lib/invitation/thanks";
import { getPublishedInvitationBySlug } from "@/server/invitations/public-query";
import { isUnlocked } from "@/server/invitations/lock";
import { UnlockForm } from "@/components/invitation/public/public-forms";

type InvitationPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: InvitationPageProps): Promise<Metadata> {
  const slug = await readSlug(params);

  if (slug === "sample") {
    return invitationMetadata("민수 · 서연 결혼식", "2026년 10월 24일 · 라비앙 웨딩홀", slug);
  }

  const invitation = await getPublishedInvitationBySlug(slug);
  if (!invitation) {
    return { title: "청첩장을 찾을 수 없습니다", robots: { index: false, follow: false } };
  }
  // 공유 미리보기(쿠키 없음)에는 계속 가리고, 이 기기에서 연 뒤에는 탭 제목을 원래대로 보인다.
  if (invitation.accessPasswordHash && !(await isUnlocked(invitation))) {
    return invitationMetadata("비공개 청첩장", "비밀번호를 받은 분만 볼 수 있어요.", slug);
  }

  const eventDate = invitation.eventDate ?? invitation.weddingProject.weddingDate;
  if (showsThanks(invitation.parsedConfig, eventDate)) {
    const names = `${invitation.weddingProject.groomName} · ${invitation.weddingProject.brideName}`;
    return invitationMetadata(`${names} 감사 인사`, invitation.parsedConfig.thanks.message.split("\n")[0], slug);
  }

  const card = shareCard({
    groomName: invitation.weddingProject.groomName,
    brideName: invitation.weddingProject.brideName,
    eventDate,
    venueName: invitation.venueName ?? invitation.weddingProject.venueName,
    config: invitation.parsedConfig,
    gallery: invitation.parsedGallery
  });

  return invitationMetadata(card.title, card.description, slug);
}

function showsThanks(config: InvitationViewData["config"], eventDate: Date | null) {
  return config.thanks.enabled && isAfterWedding(eventDate);
}

function invitationMetadata(title: string, description: string, slug: string): Metadata {
  return {
    title,
    description,
    // 연락처·계좌가 담긴 페이지라 검색엔진 색인을 막는다. 링크 미리보기(OG)는 그대로 동작한다.
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      url: `/i/${slug}`
    }
  };
}

async function readSlug(params: InvitationPageProps["params"]) {
  const { slug } = await params;
  return decodeURIComponent(slug).trim();
}

export default async function InvitationPage({ params }: InvitationPageProps) {
  const slug = await readSlug(params);

  if (slug === "sample") {
    const session = await auth();

    return (
      <>
        <AppTopNav
          isAdmin={session?.user?.role === "ADMIN"}
          userName={session?.user?.name ?? session?.user?.email}
        />
        <InvitationView invitation={buildSampleInvitation()} />
      </>
    );
  }

  const invitation = await getPublishedInvitationBySlug(slug);

  if (!invitation) {
    const alias = await prisma.invitationSlugAlias.findUnique({
      where: { slug },
      select: { invitationProject: { select: { publicSlug: true } } }
    });
    if (alias) {
      permanentRedirect(`/i/${encodeURIComponent(alias.invitationProject.publicSlug)}`);
    }
    notFound();
  }

  if (!(await isUnlocked(invitation))) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f7f2ed] px-4">
        <section className="w-full max-w-sm rounded-md border border-black/5 bg-white p-6 text-center shadow-[0_20px_70px_rgba(36,36,36,0.08)]">
          <h1 className="text-xl font-semibold text-ink">비공개 청첩장</h1>
          <p className="mt-2 mb-5 text-sm leading-6 text-ink/60">신랑·신부에게 받은 비밀번호를 입력해 주세요.</p>
          <UnlockForm slug={slug} />
        </section>
      </main>
    );
  }

  const eventDate = invitation.eventDate ?? invitation.weddingProject.weddingDate;
  const afterWedding = showsThanks(invitation.parsedConfig, eventDate);
  const viewData: InvitationViewData = {
    mode: "published",
    slug,
    title: invitation.title,
    groomName: invitation.weddingProject.groomName,
    brideName: invitation.weddingProject.brideName,
    groomFatherName: invitation.groomFatherName,
    groomMotherName: invitation.groomMotherName,
    brideFatherName: invitation.brideFatherName,
    brideMotherName: invitation.brideMotherName,
    contactPhoneGroom: invitation.contactPhoneGroom,
    contactPhoneBride: invitation.contactPhoneBride,
    eventDate,
    greeting: afterWedding ? invitation.parsedConfig.thanks.message : invitation.greeting,
    afterWedding,
    venueName: invitation.venueName ?? invitation.weddingProject.venueName,
    venueAddress: invitation.venueAddress ?? invitation.weddingProject.venueAddress,
    venueDetail: invitation.venueDetail,
    mapProvider: invitation.mapProvider,
    mapLat: invitation.mapLat ? Number(invitation.mapLat) : null,
    mapLng: invitation.mapLng ? Number(invitation.mapLng) : null,
    gallery: invitation.parsedGallery,
    config: afterWedding ? thanksConfig(invitation.parsedConfig) : invitation.parsedConfig,
    rsvpEnabled: invitation.rsvpEnabled,
    guestbookEnabled: invitation.guestbookEnabled,
    nameOrder: invitation.shareLink?.overrides.nameOrder,
    emphasizeParents: invitation.shareLink?.overrides.emphasizeParents,
    lockedSide:
      invitation.shareLink && invitation.shareLink.side !== "UNKNOWN" ? invitation.shareLink.side : undefined,
    guestbookEntries: invitation.guestbookEntries.map((entry) => ({
      id: entry.id,
      name: entry.name,
      message: entry.message,
      isPrivate: entry.isPrivate,
      canEdit: Boolean(entry.passwordHash)
    }))
  };

  return <InvitationView invitation={viewData} />;
}

function buildSampleInvitation(): InvitationViewData {
  const config = createDefaultInvitationConfig("soft-rose");

  config.galleryOptions.displayMode = "animated";
  config.galleryOptions.showSaveButton = true;
  config.visibility.contacts = true;
  config.copy.heroDescription =
    "서로의 하루를 닮아가며 차분하게 쌓아온 시간 끝에 결혼합니다.";
  config.copy.locationDescription = "예식장 안내와 함께 홀, 층, 주차 정보를 확인해 주세요.";
  config.venueGuide.hall = "그랜드 라비앙 로즈홀";
  config.venueGuide.floor = "3층";
  config.venueGuide.parking = "건물 지하 1-4층, 2시간 무료";
  config.venueGuide.meal = "예식 후 4층 연회장 뷔페";
  config.venueGuide.extra = "지하철 2호선 도보 4분";
  config.bankAccounts = [
    {
      id: "sample-account-1",
      label: "신랑측",
      bankName: "국민은행",
      accountNumber: "123456-00-123456",
      holderName: "김민수"
    },
    {
      id: "sample-account-2",
      label: "신부측",
      bankName: "신한은행",
      accountNumber: "987654-00-987654",
      holderName: "이서연"
    }
  ];

  return {
    mode: "sample",
    title: "민수 그리고 서연의 결혼식",
    groomName: "민수",
    brideName: "서연",
    groomFatherName: "김영호",
    groomMotherName: "박미정",
    brideFatherName: "이정우",
    brideMotherName: "최윤희",
    eventDate: new Date("2026-10-24T14:00:00+09:00"),
    greeting: "서로의 계절이 되어 준 두 사람이, 소중한 분들과 새로운 시작을 나누고 싶습니다.",
    venueName: "라비앙 웨딩홀",
    venueAddress: "서울 강남구 테헤란로 123",
    venueDetail: "3층 로즈홀",
    contactPhoneGroom: "010-1234-5678",
    contactPhoneBride: "010-9876-5432",
    mapProvider: "kakao",
    mapLat: 37.5004,
    mapLng: 127.0368,
    gallery: [
      createSampleGalleryItem("sample-1", "Together", "#ead8dd"),
      createSampleGalleryItem("sample-2", "Promise", "#dfe8dc"),
      createSampleGalleryItem("sample-3", "Cherish", "#eee0c8"),
      createSampleGalleryItem("sample-4", "Forever", "#ddd7ea")
    ],
    config,
    rsvpEnabled: true,
    guestbookEnabled: true,
    guestbookEntries: [
      {
        id: "sample-message-1",
        name: "지연",
        message: "두 분의 시작을 진심으로 축하해요. 오래도록 다정한 하루가 계속되길 바라요.",
        isPrivate: false,
        canEdit: false
      },
      {
        id: "sample-message-2",
        name: "현우",
        message: "함께 웃는 날이 더 많아질 거예요. 정말 축하합니다.",
        isPrivate: false,
        canEdit: false
      }
    ]
  };
}

function createSampleGalleryItem(id: string, title: string, accent: string) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 900 1200">
      <defs>
        <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stop-color="#fbf7f4"/>
          <stop offset="100%" stop-color="${accent}"/>
        </linearGradient>
      </defs>
      <rect width="900" height="1200" fill="url(#bg)"/>
      <rect x="84" y="96" width="732" height="1008" rx="26" fill="rgba(255,255,255,0.38)" stroke="rgba(255,255,255,0.82)" stroke-width="2"/>
      <circle cx="450" cy="500" r="148" fill="rgba(255,255,255,0.48)"/>
      <text x="450" y="835" fill="#242424" font-family="Georgia, serif" font-size="54" text-anchor="middle">${title}</text>
    </svg>
  `;

  return {
    id,
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    fileName: `${id}.svg`,
    alt: `${title} sample image`
  };
}
