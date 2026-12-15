
import { Worker } from "bullmq";

import {
  REVIEW_QUEUE_NAME,
  type ReviewJobData,
} from "../queues/review.queue.js";

import { createHash } from "node:crypto";

import {
  enqueueAIReviewJob,
} from "../queues/ai-review.queue.js";

import { createRedisConnection } from "../config/redis.js";
import { prisma } from "../config/prisma.js";
import { getPullRequestFiles, getPullRequestFileContents } from "../modules/repository/repository.service.js";

import { filterChangedFiles } from "../modules/code-analysis/filtering/file-filter.js";
import { analyzeJavaScript } from "../modules/code-analysis/analyzers/javascript-analyzer.js";
import { Prisma } from "../../generated/prisma/client.js";
import { analyzePHP } from "../modules/code-analysis/analyzers/php-analyzer.js";
import { analyzeWithSemgrep } from "../modules/code-analysis/analyzers/semgrep-analyzer.js";
import type { StaticFinding } from "../modules/code-analysis/types/analysis.types.js";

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

    // 2. Fetch changed files from GitHub.
    const changedFiles = await getPullRequestFiles(
      userId,
      repositoryId,
      pullNumber
    );

    // 3. Filter supported files.
    const analyzableFiles = filterChangedFiles(changedFiles);

    const sourceFiles = await getPullRequestFileContents(
      userId,
      repositoryId,
      analyzableFiles
    );

    console.log("Source files fetched:", sourceFiles.length);



    for (const file of sourceFiles) {
      if (file.content !== null) {
        console.log(
          `Source fetched successfully: ${file.filename}`
        );
      } else {
        console.log(
          `Source skipped: ${file.filename} - ${file.skippedReason}`
        );
      }
    }

    console.log("Total changed files:", changedFiles.length);
    console.log("Analyzable files:", analyzableFiles.length);

    for (const file of analyzableFiles) {
      console.log(`- ${file.filename} (${file.language})`);
    }



    // 5. Run static analysis.
    const staticFindings: StaticFinding[] = [];
    const toolsUsed = new Set<string>();

    // Run Semgrep once across all supported source files.
    const semgrepFiles = sourceFiles.flatMap((sourceFile) => {
      const analyzableFile = analyzableFiles.find(
        (file) => file.filename === sourceFile.filename
      );

      if (
        !analyzableFile ||
        sourceFile.skippedReason ||
        sourceFile.content === null
      ) {
        return [];
      }

      return [
        {
          filename: sourceFile.filename,
          content: sourceFile.content,
        },
      ];
    });

    if (semgrepFiles.length > 0) {
      console.log(
        `Running Semgrep on ${semgrepFiles.length} files`
      );

      const semgrepFindings =
        await analyzeWithSemgrep(semgrepFiles);

      staticFindings.push(...semgrepFindings);
      toolsUsed.add("Semgrep");
    }

    for (const sourceFile of sourceFiles) {
      const analyzableFile = analyzableFiles.find(
        (file) => file.filename === sourceFile.filename
      );

      if (
        !analyzableFile ||
        sourceFile.skippedReason ||
        sourceFile.content === null
      ) {
        continue;
      }

      if (analyzableFile.language === "javascript") {
        console.log(`Running ESLint: ${sourceFile.filename}`);

        const findings = await analyzeJavaScript(
          sourceFile.filename,
          sourceFile.content
        );

        staticFindings.push(...findings);
        toolsUsed.add("ESLint");
      }

      else if (analyzableFile.language === "php") {
        console.log(`Running PHP_CodeSniffer: ${sourceFile.filename}`);

        const findings = await analyzePHP(
          sourceFile.filename,
          sourceFile.content
        );

        staticFindings.push(...findings);
        toolsUsed.add("PHP_CodeSniffer");
      }
    }
    // 4. Prepare analysis summary.
    const result: Prisma.InputJsonObject = {
      success: true,
      message: "Static analysis completed successfully",

      reviewId,
      repositoryId,
      pullNumber,

      totalChangedFiles: changedFiles.length,
      analyzableFilesCount: analyzableFiles.length,

      skippedFilesCount:
        changedFiles.length - analyzableFiles.length,

      staticAnalysis: {
        tools: Array.from(toolsUsed),

        totalFindings: staticFindings.length,

        errors: staticFindings.filter(
          (finding) => finding.severity === "error"
        ).length,



        warnings: staticFindings.filter(
          (finding) => finding.severity === "warning"
        ).length,

        infos: staticFindings.filter(
          (finding) => finding.severity === "info"
        ).length,


        findings: staticFindings.map((finding) => ({
          tool: finding.tool,
          ruleId: finding.ruleId,
          severity: finding.severity,
          message: finding.message,
          filename: finding.filename,
          line: finding.line,
          column: finding.column,

          ...(finding.metadata
            ? {
              metadata: JSON.parse(
                JSON.stringify(finding.metadata)
              ),
            }
            : {}),
        })),
      },



      analyzableFiles: analyzableFiles.map((file) => ({
        filename: file.filename,
        language: file.language,
        status: file.status,
        additions: file.additions,
        deletions: file.deletions,
      })),
    };

    // 3. Save result and mark review COMPLETED

    // 1. Save static result and mark Review COMPLETED.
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

    console.log("Static review completed:", reviewId);

    // 2. Calculate a hash to identify this exact static-analysis input.
    const inputHash = createHash("sha256")
      .update(JSON.stringify(result.staticAnalysis))
      .digest("hex");

    // 3. Check whether an AI review already exists for this input.
    const existingAIReview = await prisma.aIReview.findFirst({
      where: {
        reviewId,
        inputHash,
        status: {
          in: ["QUEUED", "PROCESSING", "COMPLETED"],
        },
      },
    });

    // 4. Only create a new AI review if there are findings.
    const staticAnalysis = result.staticAnalysis;

    if (
      staticAnalysis &&
      typeof staticAnalysis === "object" &&
      "findings" in staticAnalysis &&
      Array.isArray(staticAnalysis.findings) &&
      staticAnalysis.findings.length > 0 &&
      !existingAIReview
    ) {
      // 5. Create the AIReview database record.
      const aiReview = await prisma.aIReview.create({
        data: {
          reviewId,
          status: "QUEUED",
          provider: "google",
          model:
            process.env.GEMINI_MODEL ||
            "gemini-3-flash-preview",
          promptVersion: "v1",
          inputHash,
        },
      });

      console.log("AIReview record created:", aiReview.id);

      // 6. Add the AI review to its independent BullMQ queue.
      try {
        const aiJob = await enqueueAIReviewJob({
          aiReviewId: aiReview.id,
          reviewId,
        });

        // Store BullMQ job ID for tracking.
        await prisma.aIReview.update({
          where: {
            id: aiReview.id,
          },
          data: {
            bullmqJobId: aiJob.id,
          },
        });

        console.log("AI review queued successfully:", aiJob.id);
      } catch (error) {
        // Do not fail or change the completed static review.
        console.error(
          "AI review enqueue failed. AIReview remains QUEUED:",
          error
        );
      }
    } else if (existingAIReview) {
      console.log(
        "AI review already exists:",
        existingAIReview.id,
        existingAIReview.status
      );
    } else {
      console.log(
        "No static findings. Skipping AI review:",
        reviewId
      );
    }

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
