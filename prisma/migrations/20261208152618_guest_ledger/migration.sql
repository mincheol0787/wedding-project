-- CreateTable
CREATE TABLE "GuestLedgerEntry" (
    "id" TEXT NOT NULL,
    "invitationProjectId" TEXT NOT NULL,
    "rsvpId" TEXT,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "side" "GuestSide" NOT NULL DEFAULT 'UNKNOWN',
    "relation" TEXT,
    "amount" INTEGER,
    "method" TEXT,
    "attended" BOOLEAN,
    "thanked" BOOLEAN NOT NULL DEFAULT false,
    "memo" TEXT,
    "duplicateSuspect" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "GuestLedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GuestLedgerEntry_rsvpId_key" ON "GuestLedgerEntry"("rsvpId");

-- CreateIndex
CREATE INDEX "GuestLedgerEntry_invitationProjectId_deletedAt_idx" ON "GuestLedgerEntry"("invitationProjectId", "deletedAt");

-- AddForeignKey
ALTER TABLE "GuestLedgerEntry" ADD CONSTRAINT "GuestLedgerEntry_invitationProjectId_fkey" FOREIGN KEY ("invitationProjectId") REFERENCES "InvitationProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuestLedgerEntry" ADD CONSTRAINT "GuestLedgerEntry_rsvpId_fkey" FOREIGN KEY ("rsvpId") REFERENCES "RSVP"("id") ON DELETE SET NULL ON UPDATE CASCADE;
