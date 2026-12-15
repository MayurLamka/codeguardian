
import { Queue } from "bullmq";
import { createRedisConnection } from "../config/redis.js";

export const AI_REVIEW_QUEUE_NAME = "ai-review";

export interface AIReviewJobData {
  aiReviewId: string;
  reviewId: string;
}

export const aiReviewQueue = new Queue<AIReviewJobData>(
  AI_REVIEW_QUEUE_NAME,
  {
    connection: createRedisConnection(),

    defaultJobOptions: {
      attempts: 3,

      backoff: {
        type: "exponential",
        delay: 5000,
      },

      removeOnComplete: 100,
      removeOnFail: 500,
    },
  }
);

export async function enqueueAIReviewJob(data: AIReviewJobData) {
  const job = await aiReviewQueue.add(
    "analyze-review-with-ai",
    data,
    {
      // Prevent duplicate jobs for the same AIReview record.
      // BullMQ custom job IDs must not contain colons.
      jobId: `ai-review-${data.aiReviewId}`,
    }
  );

  return job;
}
