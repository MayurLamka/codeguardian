export type SupportedLanguage = "javascript" | "php";

export interface ChangedFileInput {
  sha: string | null;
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
}

export interface StaticFinding {
  tool: string;
  ruleId: string | null;
  severity: "error" | "warning" | "info";
  message: string;
  filename: string;
  line: number | null;
  column: number | null;
  metadata?: FindingMetadata;
}

export interface AnalyzableFile extends ChangedFileInput {
  language: SupportedLanguage;
}