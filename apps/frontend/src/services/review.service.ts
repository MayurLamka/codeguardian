
import api from "./api";
import type {
  ReviewHistoryResponse,
  ReviewDetailsResponse,
} from "../types/review.types";

export interface ReviewHistoryParams {
  page?: number;
  limit?: number;
  status?: string;
  repositoryId?: string;
}

export const getReviewHistory = async (
  params: ReviewHistoryParams = {}
): Promise<ReviewHistoryResponse> => {
  const response = await api.get<ReviewHistoryResponse>("/reviews", {
    params,
  });

  return response.data;
};

export const getReviewById = async (
  reviewId: string
): Promise<ReviewDetailsResponse> => {
  const response = await api.get<ReviewDetailsResponse>(
    `/reviews/${encodeURIComponent(reviewId)}`
  );

  return response.data;
};
