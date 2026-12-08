import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { BGM_MAX_BYTES } from "@/lib/invitation/publish";

// 배경음악은 함수 요청 크기 제한(4.5MB)을 넘을 수 있어, 브라우저가 저장소로 직접 올리도록 토큰만 발급한다.
export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ error: "파일 저장소가 설정되지 않아 음원을 올릴 수 없습니다." }, { status: 501 });
  }

  try {
    const result = await handleUpload({
      body: (await request.json()) as HandleUploadBody,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith("bgm/")) {
          throw new Error("잘못된 업로드 경로입니다.");
        }
        return {
          allowedContentTypes: ["audio/mpeg"],
          maximumSizeInBytes: BGM_MAX_BYTES,
          addRandomSuffix: true
        };
      }
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "음원을 올리지 못했습니다." }, { status: 400 });
  }
}
