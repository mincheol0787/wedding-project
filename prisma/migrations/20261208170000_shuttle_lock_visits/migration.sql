-- AlterTable
ALTER TABLE "InvitationProject" ADD COLUMN     "accessPasswordHash" TEXT;

-- AlterTable
ALTER TABLE "RSVP" ADD COLUMN     "shuttle" BOOLEAN;

-- CreateTable
CREATE TABLE "InvitationVisit" (
    "id" TEXT NOT NULL,
    "invitationProjectId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "InvitationVisit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InvitationVisit_invitationProjectId_day_key" ON "InvitationVisit"("invitationProjectId", "day");

-- AddForeignKey
ALTER TABLE "InvitationVisit" ADD CONSTRAINT "InvitationVisit_invitationProjectId_fkey" FOREIGN KEY ("invitationProjectId") REFERENCES "InvitationProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

