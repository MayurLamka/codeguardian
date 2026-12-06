
import { Worker } from "bullmq";

import {
  REVIEW_QUEUE_NAME,
  type ReviewJobData,
} from "../queues/review.queue.js";

import { createRedisConnection } from "../config/redis.js";
import { prisma } from "../config/prisma.js";

const connection = createRedisConnection();

const reviewWorker = new Worker<ReviewJobData>(
  REVIEW_QUEUE_NAME,

  async (job) => {
    const {
      reviewId,
      userId,
      repositoryId,
      pullNumber,
    } = job.data;

    console.log("================================");
    console.log("Processing review job:", job.id);
    console.log("Review ID:", reviewId);
    console.log("User ID:", userId);
    console.log("Repository ID:", repositoryId);
    console.log("Pull Request:", pullNumber);
    console.log("================================");

    // 1. Update review status to PROCESSING
    await prisma.review.update({
      where: {
        id: reviewId,
      },
      data: {
        status: "PROCESSING",
        startedAt: new Date(),
      },
    });

    // 2. Actual code review processing will be implemented later.
    // For now, simulate successful processing.

    const result = {
      success: true,
      message: "Review job processed successfully",
      reviewId,
      repositoryId,
      pullNumber,
    };

    // 3. Save result and mark review COMPLETED
    await prisma.review.update({
      where: {
        id: reviewId,
      },
      data: {
        status: "COMPLETED",
        result,
        completedAt: new Date(),
        failedReason: null,
      },
    });

    return result;
  },

  {
    connection,
    concurrency: 2,
  }
);

// Job completed
reviewWorker.on("completed", (job) => {
  console.log(`Review job ${job.id} completed`);
});

// Job failed
reviewWorker.on("failed", async (job, error) => {
  console.error(
    `Review job ${job?.id} failed:`,
    error.message
  );

  if (!job) return;

  // Check whether all retry attempts have been exhausted
  const maxAttempts = job.opts.attempts ?? 1;

  if (job.attemptsMade < maxAttempts) {
    console.log(
      `Review job ${job.id} failed temporarily. Retrying...`
    );

    return;
  }

  // Only mark FAILED after the final attempt
  try {
    await prisma.review.update({
      where: {
        id: job.data.reviewId,
      },
      data: {
        status: "FAILED",
        failedReason: error.message,
        completedAt: new Date(),
      },
    });

    console.log(
      `Review ${job.data.reviewId} permanently failed`
    );
  } catch (dbError) {
    console.error(
      "Failed to update review failure status:",
      dbError
    );
  }
});

reviewWorker.on("error", (error) => {
  console.error("Worker error:", error);
});

// Graceful shutdown
async function shutdown() {
  console.log("Shutting down review worker...");

  await reviewWorker.close();
  await connection.quit();

  await prisma.$disconnect();

  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

console.log("CodeGuardian review worker is running...");
