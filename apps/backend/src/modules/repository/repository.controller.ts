
import type { Request, Response } from "express";
import { prisma } from "../../config/prisma.js";

import {
  enqueueReviewJob,
  reviewQueue,
} from "../../queues/review.queue.js";

import {
  syncGitHubRepositories,
  getUserRepositories,
  getUserRepositoryById,
  getRepositoryPullRequests,
  getPullRequestFiles,
} from "./repository.service.js";

// Convert BigInt values into strings before sending JSON responses.
const serializeBigInt = (data: unknown) => {
  return JSON.parse(
    JSON.stringify(data, (_key, value) =>
      typeof value === "bigint" ? value.toString() : value
    )
  );
};


// 1. Sync GitHub repositories
export const syncRepositories = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.userId;
    const { installationId } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (
      typeof installationId !== "string" ||
      !/^\d+$/.test(installationId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid installationId is required",
      });
    }

    const repositories = await syncGitHubRepositories(
      userId,
      installationId
    );

    return res.status(200).json(
      serializeBigInt({
        success: true,
        message: "Repositories synchronized successfully",
        count: repositories.length,
        repositories,
      })
    );

  } catch (error) {
    console.error("Sync repositories error:", error);

    if (error instanceof Error) {
      if (error.message === "INSTALLATION_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "GitHub installation not found",
        });
      }

      if (error.message === "REPOSITORY_ALREADY_LINKED") {
        return res.status(409).json({
          success: false,
          message: "Repository is already linked to another user",
        });
      }
    }

    return res.status(500).json({
      success: false,
      message: "Failed to synchronize repositories",
    });
  }
};


// 2. Get all repositories of logged-in user
export const fetchUserRepositories = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const repositories = await getUserRepositories(userId);

    return res.status(200).json(
      serializeBigInt({
        success: true,
        count: repositories.length,
        repositories,
      })
    );

  } catch (error) {
    console.error("Fetch repositories error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch repositories",
    });
  }
};


// 3. Get one repository by its ID
export const fetchRepositoryById = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.userId;
    const { repositoryId } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (typeof repositoryId !== "string" || !repositoryId.trim()) {
      return res.status(400).json({
        success: false,
        message: "Valid repository ID is required",
      });
    }

    const repository = await getUserRepositoryById(
      userId,
      repositoryId
    );

    if (!repository) {
      return res.status(404).json({
        success: false,
        message: "Repository not found",
      });
    }

    return res.status(200).json(
      serializeBigInt({
        success: true,
        repository,
      })
    );

  } catch (error) {
    console.error("Fetch repository error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch repository",
    });
  }
};


// 4. Fetch Pull Requests for a repository
export const fetchRepositoryPullRequests = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.userId;
    const { repositoryId } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (typeof repositoryId !== "string" || !repositoryId.trim()) {
      return res.status(400).json({
        success: false,
        message: "Valid repository ID is required",
      });
    }

    const pullRequests = await getRepositoryPullRequests(
      userId,
      repositoryId
    );

    return res.status(200).json({
      success: true,
      count: pullRequests.length,
      pullRequests,
    });

  } catch (error) {
    console.error("Fetch Pull Requests error:", error);

    if (error instanceof Error) {
      if (error.message === "REPOSITORY_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Repository not found",
        });
      }

      if (error.message === "INSTALLATION_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "GitHub installation not found",
        });
      }

      if (error.message === "INVALID_INSTALLATION_ID") {
        return res.status(400).json({
          success: false,
          message: "Invalid installation ID",
        });
      }

      if (error.message === "INVALID_REPOSITORY_NAME") {
        return res.status(400).json({
          success: false,
          message: "Invalid repository name",
        });
      }
    }

    return res.status(502).json({
      success: false,
      message: "Unable to fetch Pull Requests from GitHub",
    });
  }
};


// 5. Fetch changed files of a Pull Request
export const fetchPullRequestFiles = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.userId;
    const { repositoryId, pullNumber } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (typeof repositoryId !== "string" || !repositoryId.trim()) {
      return res.status(400).json({
        success: false,
        message: "Valid repository ID is required",
      });
    }

    // Validate positive integer without accepting decimals or zero.
    if (
      typeof pullNumber !== "string" ||
      !/^[1-9]\d*$/.test(pullNumber)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid Pull Request number is required",
      });
    }

    const parsedPullNumber = Number(pullNumber);

    if (!Number.isSafeInteger(parsedPullNumber)) {
      return res.status(400).json({
        success: false,
        message: "Pull Request number is too large",
      });
    }

    const files = await getPullRequestFiles(
      userId,
      repositoryId,
      parsedPullNumber
    );

    return res.status(200).json({
      success: true,
      count: files.length,
      files,
    });

  } catch (error) {
    console.error("Fetch Pull Request files error:", error);

    if (error instanceof Error) {
      if (error.message === "REPOSITORY_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Repository not found",
        });
      }

      if (error.message === "INSTALLATION_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "GitHub installation not found",
        });
      }

      if (error.message === "INVALID_INSTALLATION_ID") {
        return res.status(400).json({
          success: false,
          message: "Invalid installation ID",
        });
      }

      if (error.message === "INVALID_REPOSITORY_NAME") {
        return res.status(400).json({
          success: false,
          message: "Invalid repository name",
        });
      }
    }

    return res.status(502).json({
      success: false,
      message: "Unable to fetch changed files from GitHub",
    });
  }
};

// 6. Create a background review job for a Pull Request

export const createPullRequestReview = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.userId;
    const { repositoryId, pullNumber } = req.params;

    // 1. Authenticate user
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    // 2. Validate repository ID
    if (typeof repositoryId !== "string" || !repositoryId.trim()) {
      return res.status(400).json({
        success: false,
        message: "Valid repository ID is required",
      });
    }

    // 3. Validate Pull Request number
    if (
      typeof pullNumber !== "string" ||
      !/^[1-9]\d*$/.test(pullNumber)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid Pull Request number is required",
      });
    }

    const parsedPullNumber = Number(pullNumber);

    if (!Number.isSafeInteger(parsedPullNumber)) {
      return res.status(400).json({
        success: false,
        message: "Pull Request number is too large",
      });
    }

    // 4. Verify repository ownership
    const repository = await getUserRepositoryById(
      userId,
      repositoryId
    );

    if (!repository) {
      return res.status(404).json({
        success: false,
        message: "Repository not found",
      });
    }

    // 5. Create persistent Review record
    const review = await prisma.review.create({
      data: {
        userId,
        repositoryId,
        pullNumber: parsedPullNumber,
        status: "QUEUED",
      },
    });

    // 6. Add review job to BullMQ
    let job;

    try {
      job = await enqueueReviewJob({
        reviewId: review.id,
        userId,
        repositoryId,
        pullNumber: parsedPullNumber,
      });
    } catch (queueError) {
      // Queue insertion failed.
      // Update PostgreSQL so the record isn't stuck in QUEUED.

      await prisma.review.update({
        where: {
          id: review.id,
        },
        data: {
          status: "FAILED",
          failedReason:
            queueError instanceof Error
              ? queueError.message
              : "Failed to enqueue review job",
          completedAt: new Date(),
        },
      });

      throw queueError;
    }

    // 7. Save BullMQ job ID in PostgreSQL
    await prisma.review.update({
      where: {
        id: review.id,
      },
      data: {
        bullmqJobId: String(job.id),
      },
    });

    // 8. Return review information
    return res.status(202).json({
      success: true,
      message: "Pull Request review queued successfully",
      reviewId: review.id,
      jobId: job.id,
      status: "QUEUED",
    });

  } catch (error) {
    console.error("Create review job error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to queue Pull Request review",
    });
  }
};


// Get the status of a Pull Request review job

export const getPullRequestReviewStatus = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.userId;
    const { jobId } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (typeof jobId !== "string" || !jobId.trim()) {
      return res.status(400).json({
        success: false,
        message: "Valid job ID is required",
      });
    }

    // Read persistent review data from PostgreSQL
    const review = await prisma.review.findFirst({
      where: {
        bullmqJobId: jobId,
        userId,
      },
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review job not found",
      });
    }

    return res.status(200).json({
      success: true,
      reviewId: review.id,
      jobId: review.bullmqJobId,
      status: review.status.toLowerCase(),
      progress: null,
      result: review.result,
      failedReason: review.failedReason,
      timestamps: {
        processedAt: review.startedAt,
        finishedAt: review.completedAt,
      },
    });

  } catch (error) {
    console.error("Get review status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch review status",
    });
  }
};
