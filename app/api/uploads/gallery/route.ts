import { put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@/auth";

const MAX_BYTES = 1_000_000;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

// 편집기에서 압축한 사진을 파일 저장소에 올리고 공개 주소를 돌려준다.
export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    // 저장소가 없는 환경(로컬)에서는 편집기가 예전처럼 DB에 사진을 넣는다.
    return NextResponse.json({ error: "사진 저장소가 설정되지 않았습니다." }, { status: 501 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");

  if (!(file instanceof File) || !TYPES[file.type]) {
    return NextResponse.json({ error: "jpg, png, webp 사진만 올릴 수 있습니다." }, { status: 400 });
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "사진이 너무 큽니다. 더 작은 사진을 올려 주세요." }, { status: 400 });
  }

  const blob = await put(`gallery/${session.user.id}/${randomUUID()}.${TYPES[file.type]}`, file, {
    access: "public",
    contentType: file.type,
    cacheControlMaxAge: 60 * 60 * 24 * 365
  });

  return NextResponse.json({ url: blob.url });
}
