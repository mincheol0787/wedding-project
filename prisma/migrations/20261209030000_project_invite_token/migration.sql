-- AlterTable
ALTER TABLE "WeddingProject" ADD COLUMN "inviteToken" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "WeddingProject_inviteToken_key" ON "WeddingProject"("inviteToken");
