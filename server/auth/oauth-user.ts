import { prisma } from "@/lib/prisma";

type OAuthProfile = {
  provider: string;
  providerAccountId: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
};

// shortcut: 같은 이메일의 기존 계정과 자동으로 합치지 않는다(남의 계정 가로채기 방지). 합치기가 필요하면 로그인 상태에서 연결하는 화면을 만든다.
export function oauthEmail(profile: OAuthProfile, emailTaken: boolean) {
  return profile.email && !emailTaken
    ? profile.email
    : `${profile.provider}-${profile.providerAccountId}@users.noreply.mcpage.kro.kr`;
}

export async function findOrCreateOAuthUser(profile: OAuthProfile) {
  const account = await prisma.account.findUnique({
    where: { provider_providerAccountId: { provider: profile.provider, providerAccountId: profile.providerAccountId } },
    select: { user: { select: { id: true, role: true, deletedAt: true } } }
  });
  if (account) return account.user;

  const emailTaken = profile.email
    ? Boolean(await prisma.user.findUnique({ where: { email: profile.email }, select: { id: true } }))
    : false;

  return prisma.user.create({
    data: {
      name: profile.name ?? null,
      email: oauthEmail(profile, emailTaken),
      image: profile.image ?? null,
      accounts: { create: { type: "oauth", provider: profile.provider, providerAccountId: profile.providerAccountId } }
    },
    select: { id: true, role: true, deletedAt: true }
  });
}
