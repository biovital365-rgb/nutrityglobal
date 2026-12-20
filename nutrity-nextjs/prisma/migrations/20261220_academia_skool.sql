-- Additive migration for Academia Skool-style (Community, Drip, eBooks, Calendar, Gamification)
-- Safe to run multiple times (idempotent guards)

ALTER TABLE "Course"
  ADD COLUMN IF NOT EXISTS "sortOrder" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "Lesson"
  ADD COLUMN IF NOT EXISTS "moduleTitle" TEXT,
  ADD COLUMN IF NOT EXISTS "dripDays" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS "CommunityPost" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT,
  "authorId" TEXT NOT NULL,
  "category" TEXT NOT NULL DEFAULT 'PREGUNTAS',
  "title" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "isPinned" BOOLEAN NOT NULL DEFAULT false,
  "isHidden" BOOLEAN NOT NULL DEFAULT false,
  "reportCount" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CommunityPost_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CommunityPost_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "CommunityPost_category_isHidden_isPinned_createdAt_idx"
  ON "CommunityPost"("category", "isHidden", "isPinned", "createdAt");
CREATE INDEX IF NOT EXISTS "CommunityPost_authorId_idx" ON "CommunityPost"("authorId");

CREATE TABLE IF NOT EXISTS "CommunityComment" (
  "id" TEXT NOT NULL,
  "postId" TEXT NOT NULL,
  "authorId" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "isHidden" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityComment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CommunityComment_postId_fkey" FOREIGN KEY ("postId") REFERENCES "CommunityPost"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "CommunityComment_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "CommunityComment_postId_createdAt_idx" ON "CommunityComment"("postId", "createdAt");

CREATE TABLE IF NOT EXISTS "CommunityLike" (
  "id" TEXT NOT NULL,
  "postId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityLike_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CommunityLike_postId_fkey" FOREIGN KEY ("postId") REFERENCES "CommunityPost"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "CommunityLike_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "CommunityLike_postId_userId_key" ON "CommunityLike"("postId", "userId");

CREATE TABLE IF NOT EXISTS "Ebook" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "coverUrl" TEXT NOT NULL,
  "fileUrl" TEXT NOT NULL,
  "priceCents" INTEGER NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "gatewayPriceId" TEXT,
  "isVisible" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Ebook_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "Ebook_isVisible_sortOrder_idx" ON "Ebook"("isVisible", "sortOrder");

CREATE TABLE IF NOT EXISTS "EbookPurchase" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "ebookId" TEXT NOT NULL,
  "amountCents" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "stripeSessionId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PAID',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EbookPurchase_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "EbookPurchase_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "EbookPurchase_ebookId_fkey" FOREIGN KEY ("ebookId") REFERENCES "Ebook"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "EbookPurchase_stripeSessionId_key" ON "EbookPurchase"("stripeSessionId");
CREATE UNIQUE INDEX IF NOT EXISTS "EbookPurchase_userId_ebookId_key" ON "EbookPurchase"("userId", "ebookId");
CREATE INDEX IF NOT EXISTS "EbookPurchase_userId_idx" ON "EbookPurchase"("userId");

CREATE TABLE IF NOT EXISTS "AcademyEvent" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "startsAt" TIMESTAMP(3) NOT NULL,
  "timezone" TEXT NOT NULL DEFAULT 'America/La_Paz',
  "meetingUrl" TEXT,
  "sprintDay" INTEGER,
  "isPublished" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AcademyEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "AcademyEvent_isPublished_startsAt_idx" ON "AcademyEvent"("isPublished", "startsAt");

CREATE TABLE IF NOT EXISTS "AcademySettings" (
  "id" TEXT NOT NULL DEFAULT 'default',
  "leaderboardEnabled" BOOLEAN NOT NULL DEFAULT true,
  "communityRules" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AcademySettings_pkey" PRIMARY KEY ("id")
);

INSERT INTO "AcademySettings" ("id", "leaderboardEnabled", "communityRules", "updatedAt")
VALUES (
  'default',
  true,
  'Espacio educativo sobre hábitos cotidianos. No compartas datos clínicos privados ni solicites diagnósticos o dosis de medicamentos. Respeta el ritmo de cada participante.',
  CURRENT_TIMESTAMP
)
ON CONFLICT ("id") DO NOTHING;
