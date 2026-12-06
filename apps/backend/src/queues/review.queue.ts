
import { Queue } from "bullmq";
import { createRedisConnection } from "../config/redis.js";

export const REVIEW_QUEUE_NAME = "code-review";

export interface ReviewJobData {
  reviewId: string;
  userId: string;
  repositoryId: string;
  pullNumber: number;
}

export const reviewQueue = new Queue<ReviewJobData>(
  REVIEW_QUEUE_NAME,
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

export async function enqueueReviewJob(data: ReviewJobData) {
  const job = await reviewQueue.add(
    "review-pull-request",
    data
  );

  return job;
}
