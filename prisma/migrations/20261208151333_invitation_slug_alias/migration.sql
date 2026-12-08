-- CreateTable
CREATE TABLE "InvitationSlugAlias" (
    "slug" TEXT NOT NULL,
    "invitationProjectId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InvitationSlugAlias_pkey" PRIMARY KEY ("slug")
);

-- CreateIndex
CREATE INDEX "InvitationSlugAlias_invitationProjectId_idx" ON "InvitationSlugAlias"("invitationProjectId");

-- AddForeignKey
ALTER TABLE "InvitationSlugAlias" ADD CONSTRAINT "InvitationSlugAlias_invitationProjectId_fkey" FOREIGN KEY ("invitationProjectId") REFERENCES "InvitationProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;
