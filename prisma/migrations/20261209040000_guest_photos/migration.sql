-- CreateTable
CREATE TABLE "GuestPhoto" (
    "id" TEXT NOT NULL,
    "invitationProjectId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "guestName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "GuestPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GuestPhoto_invitationProjectId_createdAt_idx" ON "GuestPhoto"("invitationProjectId", "createdAt");

-- AddForeignKey
ALTER TABLE "GuestPhoto" ADD CONSTRAINT "GuestPhoto_invitationProjectId_fkey" FOREIGN KEY ("invitationProjectId") REFERENCES "InvitationProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;
