import type { InvitationConfig } from "@/lib/invitation/types";

// 감사 페이지에서는 응답 폼·계좌·길찾기·달력을 숨기고 인사말 자리에 감사 문구를 보인다.
export function thanksConfig(config: InvitationConfig): InvitationConfig {
  return {
    ...config,
    visibility: { ...config.visibility, calendar: false, gift: false, rsvp: false, location: false, greeting: true },
    copy: { ...config.copy, heroEyebrow: "Thank You" }
  };
}
