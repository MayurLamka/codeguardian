
import type { ReviewJobStatus } from "../services/repository.service";

export interface ReviewRepository {
  id: string;
  fullName: string;
  owner: string;
}

export interface ReviewHistoryItem {
  id: string;
  pullNumber: number;
  status: ReviewJobStatus | string;
  result: unknown;
  failedReason: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  repository: ReviewRepository;
}

export interface ReviewHistoryResponse {
  success: boolean;
  reviews: ReviewHistoryItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ReviewDetailsResponse {
  success: boolean;
  review: ReviewHistoryItem;
}
