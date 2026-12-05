import { Worker } from "bullmq";
import {
  REVIEW_QUEUE_NAME,
  type ReviewJobData,
} from "../queues/review.queue.js";
import { createRedisConnection } from "../config/redis.js";

const connection = createRedisConnection();

const reviewWorker = new Worker<ReviewJobData>(
  REVIEW_QUEUE_NAME,

  async (job) => {
    console.log("================================");
    console.log("Processing review job:", job.id);
    console.log("User ID:", job.data.userId);
    console.log("Repository ID:", job.data.repositoryId);
    console.log("Pull Request:", job.data.pullNumber);
    console.log("================================");

    // Actual code review processing will be implemented later.

    return {
      success: true,
      message: "Review job processed successfully",
    };
  },

  {
    connection,
    concurrency: 2,
  }
);

reviewWorker.on("completed", (job) => {
  console.log(`Review job ${job.id} completed`);
});

reviewWorker.on("failed", (job, error) => {
  console.error(`Review job ${job?.id} failed:`, error.message);
});

reviewWorker.on("error", (error) => {
  console.error("Worker error:", error);
});

async function shutdown() {
  console.log("Shutting down review worker...");

  await reviewWorker.close();
  await connection.quit();

  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

console.log("CodeGuardian review worker is running...");