-- 운영 DB에 이미 수동으로 만든 테이블이 있을 수 있어 모든 구문을 멱등으로 작성한다.

-- CreateEnum
DO $$ BEGIN
    CREATE TYPE "ScheduleCategory" AS ENUM ('MEETING', 'VENUE', 'STUDIO', 'DRESS', 'MAKEUP', 'INVITATION', 'VIDEO', 'PAYMENT', 'TODO');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "ProjectScheduleEvent" (
    "id" TEXT NOT NULL,
    "weddingProjectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "category" "ScheduleCategory" NOT NULL DEFAULT 'TODO',
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3),
    "isAllDay" BOOLEAN NOT NULL DEFAULT false,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "ProjectScheduleEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ProjectScheduleEvent_weddingProjectId_startsAt_idx" ON "ProjectScheduleEvent"("weddingProjectId", "startsAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ProjectScheduleEvent_weddingProjectId_isCompleted_idx" ON "ProjectScheduleEvent"("weddingProjectId", "isCompleted");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ProjectScheduleEvent_deletedAt_idx" ON "ProjectScheduleEvent"("deletedAt");

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "ProjectScheduleEvent" ADD CONSTRAINT "ProjectScheduleEvent_weddingProjectId_fkey" FOREIGN KEY ("weddingProjectId") REFERENCES "WeddingProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
