
import api from "./api";
import type { Repository } from "../types/repository.types";
import type { PullRequest } from "../types/pull-request.types";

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
  status: "added" | "modified" | "removed" | "renamed" | string;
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

interface CreateReviewJobResponse {
  success: boolean;
  message: string;
  jobId: string | number;
  status: string;
}

export type ReviewJobStatus =
  | "queued"
  | "processing"
  | "completed"
  | "failed";

export interface ReviewJobStatusResponse {
  success: boolean;
  jobId: string;
  status: ReviewJobStatus;
  progress: unknown;
  result: unknown;
  failedReason: string | null;
  timestamps: {
    processedAt: number | null;
    finishedAt: number | null;
  };
}

// Get all repositories
export const getRepositories = async (): Promise<Repository[]> => {
  const response = await api.get<GetRepositoriesResponse>("/repositories");
  return response.data.repositories;
};

// Get one repository
export const getRepositoryById = async (
  repositoryId: string
): Promise<Repository> => {
  const response = await api.get<GetRepositoryResponse>(
    `/repositories/${repositoryId}`
  );

  return response.data.repository;
};

// Get repository Pull Requests
export const getRepositoryPullRequests = async (
  repositoryId: string
): Promise<PullRequest[]> => {
  const response = await api.get<GetPullRequestsResponse>(
    `/repositories/${repositoryId}/pulls`
  );

  return response.data.pullRequests;
};

// Get changed files for a Pull Request
export const getPullRequestFiles = async (
  repositoryId: string,
  pullNumber: number
): Promise<PullRequestFile[]> => {
  const response = await api.get<GetPullRequestFilesResponse>(
    `/repositories/${repositoryId}/pulls/${pullNumber}/files`
  );

  return response.data.files;
};

// Create a background review job
export const createPullRequestReview = async (
  repositoryId: string,
  pullNumber: number
): Promise<CreateReviewJobResponse> => {
  const response = await api.post<CreateReviewJobResponse>(
    `/repositories/${repositoryId}/pulls/${pullNumber}/review`
  );

  return response.data;
};

// Get review job status
export const getReviewJobStatus = async (
  jobId: string
): Promise<ReviewJobStatusResponse> => {
  const response = await api.get<ReviewJobStatusResponse>(
    `/repositories/reviews/${encodeURIComponent(jobId)}/status`
  );

  return response.data;
};
