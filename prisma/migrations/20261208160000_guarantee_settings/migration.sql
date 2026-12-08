-- AlterTable
ALTER TABLE "InvitationProject" ADD COLUMN     "guaranteeSettings" JSONB;

-- AlterTable
ALTER TABLE "ProjectScheduleEvent" ADD COLUMN     "systemKey" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "ProjectScheduleEvent_weddingProjectId_systemKey_key" ON "ProjectScheduleEvent"("weddingProjectId", "systemKey");

