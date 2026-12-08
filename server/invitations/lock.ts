import { cookies } from "next/headers";
import { lockCookieName, lockToken, lockTokenMatches } from "@/lib/invitation/lock";

const secret = () => process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET ?? "";

// 잠금이 없거나, 이 기기에서 비밀번호로 이미 열었으면 true
export async function isUnlocked(invitation: { id: string; accessPasswordHash: string | null }) {
  if (!invitation.accessPasswordHash) return true;
  const store = await cookies();
  return lockTokenMatches(store.get(lockCookieName(invitation.id))?.value, invitation.id, invitation.accessPasswordHash, secret());
}

export async function rememberUnlock(invitation: { id: string; accessPasswordHash: string }) {
  const store = await cookies();
  store.set(lockCookieName(invitation.id), lockToken(invitation.id, invitation.accessPasswordHash, secret()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 90
  });
}
