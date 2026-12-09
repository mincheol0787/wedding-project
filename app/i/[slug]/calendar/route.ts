import { icsEvent } from "@/lib/invitation/links";
import { getPublishedInvitationBySlug } from "@/server/invitations/public-query";
import { isUnlocked } from "@/server/invitations/lock";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const slug = decodeURIComponent((await context.params).slug).trim();
  const invitation = await getPublishedInvitationBySlug(slug);
  const start = invitation?.eventDate ?? invitation?.weddingProject.weddingDate;

  if (!invitation || !start || !(await isUnlocked(invitation))) {
    return new Response("일정이 없습니다.", { status: 404 });
  }

  const body = icsEvent({
    uid: invitation.id,
    title: `${invitation.weddingProject.groomName} · ${invitation.weddingProject.brideName} 결혼식`,
    start,
    location: [invitation.venueName, invitation.venueAddress].filter(Boolean).join(" "),
    details: invitation.title
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="wedding.ics"'
    }
  });
}
