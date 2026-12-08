import type { InvitationConfig } from "@/lib/invitation/types";

// 감사 페이지에서는 응답 폼·계좌·길찾기·달력·안내 사항·응답 팝업을 숨기고 인사말 자리에 감사 문구를 보인다.
export function thanksConfig(config: InvitationConfig): InvitationConfig {
  return {
    ...config,
    visibility: { ...config.visibility, calendar: false, gift: false, rsvp: false, location: false, notice: false, greeting: true },
    rsvpPopup: false,
    copy: { ...config.copy, heroEyebrow: "Thank You" }
  };
}
