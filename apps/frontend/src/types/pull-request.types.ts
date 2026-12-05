export interface PullRequest {
  id: string;
  number: number;
  title: string;
  body: string | null;
  state: "open" | "closed";
  htmlUrl: string;
  author: string;
  createdAt: string;
  updatedAt: string;
  draft: boolean;
  baseBranch: string;
  headBranch: string;
}