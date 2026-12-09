// Resend로 텍스트 메일을 보낸다. 키가 없는 환경(로컬·프리뷰)에서는 보내지 않고 false를 돌려준다.
export const mailEnabled = Boolean(process.env.RESEND_API_KEY);

const PLACEHOLDER_EMAIL = /@users\.noreply\.mcpage\.kro\.kr$/;

// 카카오 가입자처럼 실제 주소가 없는 계정은 받는 사람에서 뺀다.
export function deliverableEmails(emails: string[]) {
  return [...new Set(emails.filter((email) => email && !PLACEHOLDER_EMAIL.test(email)))];
}

export async function sendMail(input: { to: string[]; subject: string; text: string }) {
  const to = deliverableEmails(input.to);
  if (!process.env.RESEND_API_KEY || !to.length) return false;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM ?? "MC Page <noreply@mcpage.kro.kr>",
      to,
      subject: input.subject,
      text: input.text
    })
  }).catch(() => null);

  if (!response?.ok) {
    console.error("mail send failed", response?.status, await response?.text().catch(() => ""));
    return false;
  }
  return true;
}
