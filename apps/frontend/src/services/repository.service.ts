
import api from "./api";
import type { Repository } from "../types/repository.types";
import type { PullRequest } from "../types/pull-request.types";

// -------------------- Response Types --------------------

interface GetRepositoriesResponse {
  success: boolean;
  count: number;
  repositories: Repository[];
}

interface GetRepositoryResponse {
  success: boolean;
  repository: Repository;
}

interface GetPullRequestsResponse {
  success: boolean;
  count: number;
  pullRequests: PullRequest[];
}

export interface PullRequestFile {
  sha: string;
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  changes: number;
  patch: string | null;
  previousFilename: string | null;
  blobUrl: string;
  rawUrl: string;
}

interface GetPullRequestFilesResponse {
  success: boolean;
  count: number;
  files: PullRequestFile[];
}

// -------------------- Review Types --------------------

export type ReviewJobStatus =
  | "queued"
  | "processing"
  | "completed"
  | "failed";

interface CreateReviewJobResponse {
  success: boolean;
  message: string;
  reviewId: string;
  jobId: string | number;
  status: ReviewJobStatus;
}

export interface ReviewJobStatusResponse {
  success: boolean;
  reviewId: string;
  jobId: string;
  status: ReviewJobStatus;
  progress: unknown;
  result: unknown;
  failedReason: string | null;
  timestamps: {
    processedAt: string | number | null;
    finishedAt: string | number | null;
  };
}

// -------------------- Repository APIs --------------------

export const getRepositories = async () => {
  const response = await api.get<GetRepositoriesResponse>("/repositories");
  return response.data;
};

export const getRepositoryById = async (repositoryId: string) => {
  const response = await api.get<GetRepositoryResponse>(
    `/repositories/${encodeURIComponent(repositoryId)}`
  );
  return response.data;
};

export const getRepositoryPullRequests = async (repositoryId: string) => {
  const response = await api.get<GetPullRequestsResponse>(
    `/repositories/${encodeURIComponent(repositoryId)}/pulls`
  );
  return response.data;
};

export const getPullRequestFiles = async (
  repositoryId: string,
  pullNumber: number
) => {
  const response = await api.get<GetPullRequestFilesResponse>(
    `/repositories/${encodeURIComponent(repositoryId)}/pulls/${pullNumber}/files`
  );
  return response.data;
};

// -------------------- Review APIs --------------------

export const createPullRequestReview = async (
  repositoryId: string,
  pullNumber: number
) => {
  const response = await api.post<CreateReviewJobResponse>(
    `/repositories/${encodeURIComponent(repositoryId)}/pulls/${pullNumber}/review`
  );
  return response.data;
};

export const getReviewJobStatus = async (jobId: string) => {
  const response = await api.get<ReviewJobStatusResponse>(
    `/repositories/reviews/${encodeURIComponent(jobId)}/status`
  );
  return response.data;
};
