import { put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guestPhotoError } from "@/lib/invitation/guest-photos";
import { findGuestPhotoInvitation } from "@/server/invitations/guest-photos";

// shortcut: 로그인 없는 업로드라 청첩장당 총량(GUEST_PHOTO_MAX)으로만 막는다. 악용이 보이면 IP별 횟수 제한을 붙인다.
export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  const slug = decodeURIComponent((await context.params).slug).trim();
  const invitation = await findGuestPhotoInvitation(slug);
  if (!invitation) {
    return NextResponse.json({ error: "지금은 사진을 받지 않아요." }, { status: 404 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const guestName = form?.get("guestName")?.toString().trim().slice(0, 20) || null;
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "사진을 골라 주세요." }, { status: 400 });
  }

  const count = await prisma.guestPhoto.count({ where: { invitationProjectId: invitation.id, deletedAt: null } });
  const error = guestPhotoError(file, count);
  if (error) {
    return NextResponse.json({ error }, { status: 400 });
  }

  const url = process.env.BLOB_READ_WRITE_TOKEN
    ? (
        await put(`guest-photos/${invitation.id}/${randomUUID()}.jpg`, file, {
          access: "public",
          contentType: "image/jpeg",
          cacheControlMaxAge: 60 * 60 * 24 * 365
        })
      ).url
    : // 저장소가 없는 환경(로컬)에서는 편집기 사진처럼 DB에 넣는다.
      `data:image/jpeg;base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}`;

  await prisma.guestPhoto.create({ data: { invitationProjectId: invitation.id, url, guestName } });
  return NextResponse.json({ ok: true });
}
