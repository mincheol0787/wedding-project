-- AlterTable
ALTER TABLE "RSVP" ADD COLUMN     "shareLinkId" TEXT;

-- CreateTable
CREATE TABLE "InvitationShareLink" (
    "id" TEXT NOT NULL,
    "invitationProjectId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "side" "GuestSide" NOT NULL DEFAULT 'UNKNOWN',
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "overrides" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InvitationShareLink_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InvitationShareLink_slug_key" ON "InvitationShareLink"("slug");

-- CreateIndex
CREATE INDEX "InvitationShareLink_invitationProjectId_idx" ON "InvitationShareLink"("invitationProjectId");

-- AddForeignKey
ALTER TABLE "RSVP" ADD CONSTRAINT "RSVP_shareLinkId_fkey" FOREIGN KEY ("shareLinkId") REFERENCES "InvitationShareLink"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvitationShareLink" ADD CONSTRAINT "InvitationShareLink_invitationProjectId_fkey" FOREIGN KEY ("invitationProjectId") REFERENCES "InvitationProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;
