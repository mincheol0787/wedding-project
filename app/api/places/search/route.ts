import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { env } from "@/lib/env";

type KakaoKeywordSearchResponse = {
  documents?: Array<{
    id: string;
    place_name: string;
    address_name: string;
    road_address_name: string;
    x: string;
    y: string;
    phone?: string;
    place_url?: string;
  }>;
};

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다.", results: [] }, { status: 401 });
  }

  const query =
    request.nextUrl.searchParams.get("q")?.trim() ||
    request.nextUrl.searchParams.get("query")?.trim() ||
    "";

  if (!query) {
    return NextResponse.json({ error: "검색어를 입력해주세요.", results: [] }, { status: 400 });
  }

  if (!env.KAKAO_REST_API_KEY) {
    return NextResponse.json(
      { error: "장소 검색 키가 없어 예식장을 찾지 못했습니다. 주소와 좌표를 직접 입력해 주세요.", results: [] },
      { status: 503 }
    );
  }

  try {
    const kakaoUrl = new URL("https://dapi.kakao.com/v2/local/search/keyword.json");
    kakaoUrl.searchParams.set("query", query);
    kakaoUrl.searchParams.set("size", "10");

    const response = await fetch(kakaoUrl, {
      headers: {
        Authorization: `KakaoAK ${env.KAKAO_REST_API_KEY}`
      },
      next: { revalidate: 60 * 60 }
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "장소 검색에 실패했습니다. 잠시 후 다시 시도해 주세요.", results: [] },
        { status: 502 }
      );
    }

    const data = (await response.json()) as KakaoKeywordSearchResponse;

    return NextResponse.json({
      results: (data.documents ?? []).map((item) => ({
        id: item.id,
        name: item.place_name,
        address: item.address_name,
        roadAddress: item.road_address_name,
        lat: item.y,
        lng: item.x,
        phone: item.phone,
        placeUrl: item.place_url
      }))
    });
  } catch {
    return NextResponse.json(
      { error: "장소 검색 중 문제가 발생했습니다.", results: [] },
      { status: 502 }
    );
  }
}
