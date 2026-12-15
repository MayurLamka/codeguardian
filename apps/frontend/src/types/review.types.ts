
import type { ReviewJobStatus } from "../services/repository.service";

export interface ReviewRepository {
  id: string;
  fullName: string;
  owner: string;
}

export interface FindingMetadata {
  category?: string;
  cwe?: string[];
  owasp?: string[];
  confidence?: string;
  likelihood?: string;
  impact?: string;
  references?: string[];
  technology?: string[];
  vulnerability_class?: string[];
  [key: string]: unknown;
}

export type FindingSeverity = "error" | "warning" | "info";

export interface StaticFinding {
  tool: string;
  ruleId: string | null;
  severity: FindingSeverity;
  message: string;
  filename: string;
  line: number | null;
  column: number | null;
  metadata?: FindingMetadata;
}

export interface StaticAnalysisResult {
  tools: string[];
  totalFindings: number;
  errors: number;
  warnings: number;
  info?: number;
  findings: StaticFinding[];
}

export interface ReviewResult {
  success?: boolean;
  message?: string;
  reviewId?: string;
  repositoryId?: string;
  pullNumber?: number;
  staticAnalysis?: StaticAnalysisResult;
  analyzableFiles?: Array<{
    filename: string;
    language: string;
    status: string;
    additions: number;
    deletions: number;
  }>;
  totalChangedFiles?: number;
  analyzableFilesCount?: number;
  skippedFilesCount?: number;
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
