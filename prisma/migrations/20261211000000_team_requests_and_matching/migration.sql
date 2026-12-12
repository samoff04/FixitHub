-- CreateEnum
CREATE TYPE "TeamRequestKind" AS ENUM ('APPLICATION', 'INVITE');

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'TEAM_REQUEST';
ALTER TYPE "NotificationType" ADD VALUE 'TEAM_INVITE';
ALTER TYPE "NotificationType" ADD VALUE 'TEAM_DECISION';

-- AlterTable
ALTER TABLE "User" ADD COLUMN "availability" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Team" ADD COLUMN "lookingForSkills" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "EventParticipant" ADD COLUMN "lookingForTeam" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "note" TEXT;
ALTER TABLE "Conversation" ADD COLUMN "teamId" TEXT;

-- CreateTable
CREATE TABLE "TeamRequest" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "TeamRequestKind" NOT NULL,
    "status" "RequestStatus" NOT NULL DEFAULT 'PENDING',
    "message" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3),

    CONSTRAINT "TeamRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TeamRequest_teamId_status_idx" ON "TeamRequest"("teamId", "status");
CREATE INDEX "TeamRequest_userId_status_idx" ON "TeamRequest"("userId", "status");
CREATE UNIQUE INDEX "TeamRequest_teamId_userId_key" ON "TeamRequest"("teamId", "userId");
CREATE INDEX "EventParticipant_eventId_lookingForTeam_idx" ON "EventParticipant"("eventId", "lookingForTeam");
CREATE UNIQUE INDEX "Conversation_teamId_key" ON "Conversation"("teamId");

-- AddForeignKey
ALTER TABLE "TeamRequest" ADD CONSTRAINT "TeamRequest_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamRequest" ADD CONSTRAINT "TeamRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: link legacy "team:<id>" chats to their team, and make participants match membership
UPDATE "Conversation" c
SET "teamId" = substring(c."name" from 6), "name" = NULL
WHERE c."name" LIKE 'team:%'
  AND EXISTS (SELECT 1 FROM "Team" t WHERE t."id" = substring(c."name" from 6));

INSERT INTO "ConversationParticipant" ("id", "conversationId", "userId")
SELECT 'cp_' || md5(c."id" || tm."userId"), c."id", tm."userId"
FROM "Conversation" c
JOIN "TeamMember" tm ON tm."teamId" = c."teamId"
WHERE c."teamId" IS NOT NULL
ON CONFLICT ("conversationId", "userId") DO NOTHING;

DELETE FROM "ConversationParticipant" cp
USING "Conversation" c
WHERE cp."conversationId" = c."id"
  AND c."teamId" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "TeamMember" tm WHERE tm."teamId" = c."teamId" AND tm."userId" = cp."userId");

-- AddForeignKey (after backfill so only valid teamIds are linked)
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;
