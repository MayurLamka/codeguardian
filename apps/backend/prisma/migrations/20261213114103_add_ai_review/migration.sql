-- CreateEnum
CREATE TYPE "AIReviewStatus" AS ENUM ('QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "AIReview" (
    "id" UUID NOT NULL,
    "reviewId" UUID NOT NULL,
    "bullmqJobId" TEXT,
    "status" "AIReviewStatus" NOT NULL DEFAULT 'QUEUED',
    "provider" TEXT NOT NULL DEFAULT 'google',
    "model" TEXT NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "inputHash" TEXT NOT NULL,
    "result" JSONB,
    "inputTokens" INTEGER,
    "outputTokens" INTEGER,
    "failedReason" TEXT,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AIReview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AIReview_bullmqJobId_key" ON "AIReview"("bullmqJobId");

-- CreateIndex
CREATE INDEX "AIReview_reviewId_idx" ON "AIReview"("reviewId");

-- CreateIndex
CREATE INDEX "AIReview_status_idx" ON "AIReview"("status");

-- CreateIndex
CREATE INDEX "AIReview_reviewId_inputHash_idx" ON "AIReview"("reviewId", "inputHash");

-- CreateIndex
CREATE INDEX "AIReview_createdAt_idx" ON "AIReview"("createdAt");

-- AddForeignKey
ALTER TABLE "AIReview" ADD CONSTRAINT "AIReview_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "Review"("id") ON DELETE CASCADE ON UPDATE CASCADE;
