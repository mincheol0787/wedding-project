import { createHash, randomBytes } from "node:crypto";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/server/auth/password";
import { sendMail } from "@/server/mail";

const TOKEN_TTL_MS = 60 * 60 * 1000;
const RESEND_GAP_MS = 2 * 60 * 1000;

// DB에는 토큰 원문 대신 해시만 둔다. DB가 새도 재설정 링크를 만들 수 없게.
export function hashResetToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// 가입 여부를 드러내지 않도록 호출한 쪽은 결과와 상관없이 같은 안내를 보인다.
export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findFirst({
    where: { email, deletedAt: null, passwordHash: { not: null } },
    select: { email: true }
  });
  if (!user) return;

  const identifier = `reset:${user.email}`;
  // 같은 주소로 메일 폭탄을 보내지 못하게 2분 안에 다시 요청하면 무시한다.
  const recent = await prisma.verificationToken.findFirst({
    where: { identifier, expires: { gt: new Date(Date.now() + TOKEN_TTL_MS - RESEND_GAP_MS) } }
  });
  if (recent) return;

  const token = randomBytes(32).toString("base64url");
  await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { identifier } }),
    prisma.verificationToken.create({
      data: { identifier, token: hashResetToken(token), expires: new Date(Date.now() + TOKEN_TTL_MS) }
    })
  ]);

  await sendMail({
    to: [user.email],
    subject: "[MC Page] 비밀번호 재설정 안내",
    text: [
      "비밀번호 재설정을 요청하셨습니다. 아래 링크에서 1시간 안에 새 비밀번호를 정해 주세요.",
      `${env.APP_PUBLIC_URL ?? ""}/login/reset/${token}`,
      "",
      "요청하지 않으셨다면 이 메일을 무시하셔도 됩니다."
    ].join("\n")
  });
}

export async function findValidResetToken(token: string) {
  return prisma.verificationToken.findFirst({
    where: { token: hashResetToken(token), identifier: { startsWith: "reset:" }, expires: { gt: new Date() } }
  });
}

export async function resetPassword(token: string, password: string) {
  const record = await findValidResetToken(token);
  if (!record) return false;

  const email = record.identifier.slice("reset:".length);
  await prisma.$transaction([
    prisma.user.update({ where: { email }, data: { passwordHash: await hashPassword(password) } }),
    prisma.verificationToken.deleteMany({ where: { identifier: record.identifier } })
  ]);
  return true;
}
