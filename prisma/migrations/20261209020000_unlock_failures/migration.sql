-- CreateTable
CREATE TABLE "InvitationUnlockFailure" (
    "id" TEXT NOT NULL,
    "invitationProjectId" TEXT NOT NULL,
    "clientKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InvitationUnlockFailure_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "InvitationUnlockFailure_invitationProjectId_createdAt_idx" ON "InvitationUnlockFailure"("invitationProjectId", "createdAt");

-- AddForeignKey
ALTER TABLE "InvitationUnlockFailure" ADD CONSTRAINT "InvitationUnlockFailure_invitationProjectId_fkey" FOREIGN KEY ("invitationProjectId") REFERENCES "InvitationProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

