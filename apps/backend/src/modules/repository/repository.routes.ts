
import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";

import {
  syncRepositories,
  fetchUserRepositories,
  fetchRepositoryById,
  fetchRepositoryPullRequests,
  fetchPullRequestFiles,
  createPullRequestReview,
  getPullRequestReviewStatus,
} from "./repository.controller.js";

const router = Router();

// Sync GitHub repositories
router.post("/sync", authenticate, syncRepositories);

// Get all repositories of logged-in user
router.get("/", authenticate, fetchUserRepositories);

// Get Pull Requests
router.get(
  "/:repositoryId/pulls",
  authenticate,
  fetchRepositoryPullRequests
);


// Get changed files of a Pull Request
router.get(
  "/:repositoryId/pulls/:pullNumber/files",
  authenticate,
  fetchPullRequestFiles
);

// Create a background Pull Request review
router.post(
  "/:repositoryId/pulls/:pullNumber/review",
  authenticate,
  createPullRequestReview
);

router.get(
  "/reviews/:jobId/status",
  authenticate,
  getPullRequestReviewStatus
);

// Get one repository
router.get("/:repositoryId", authenticate, fetchRepositoryById);

export default router;
