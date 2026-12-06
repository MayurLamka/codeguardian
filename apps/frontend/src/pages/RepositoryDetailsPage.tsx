
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  getRepositoryById,
  getRepositoryPullRequests,
  getPullRequestFiles,
  createPullRequestReview,
  getReviewJobStatus,
} from "../services/repository.service";

import type {
  PullRequestFile,
  ReviewJobStatus,
} from "../services/repository.service";

import type { Repository } from "../types/repository.types";
import type { PullRequest } from "../types/pull-request.types";

interface ReviewJob {
  reviewId: string;
  jobId: string;
  pullNumber: number;
  status: ReviewJobStatus;
  failedReason: string | null;
}

type DiffLine = {
  type: "addition" | "deletion" | "context" | "hunk" | "meta";
  content: string;
  oldLine?: number;
  newLine?: number;
};

const parsePatch = (patch: string): DiffLine[] => {
  const lines = patch.split("\n");
  const result: DiffLine[] = [];

  let oldLine = 0;
  let newLine = 0;

  for (const line of lines) {
    if (line.startsWith("@@")) {
      const match = line.match(
        /@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/
      );

      if (match) {
        oldLine = Number(match[1]);
        newLine = Number(match[2]);
      }

      result.push({
        type: "hunk",
        content: line,
      });

      continue;
    }

    if (line.startsWith("\\ No newline")) {
      result.push({
        type: "meta",
        content: line,
      });

      continue;
    }

    if (line.startsWith("+")) {
      result.push({
        type: "addition",
        content: line.slice(1),
        newLine,
      });

      newLine++;
      continue;
    }

    if (line.startsWith("-")) {
      result.push({
        type: "deletion",
        content: line.slice(1),
        oldLine,
      });

      oldLine++;
      continue;
    }

    if (line.startsWith(" ")) {
      result.push({
        type: "context",
        content: line.slice(1),
        oldLine,
        newLine,
      });

      oldLine++;
      newLine++;
    }
  }

  return result;
};

const getFileStatusStyle = (status: string) => {
  switch (status) {
    case "added":
      return "border-[#238636]/40 bg-[#238636]/10 text-[#3fb950]";
    case "removed":
      return "border-red-500/40 bg-red-500/10 text-red-400";
    case "renamed":
      return "border-purple-500/40 bg-purple-500/10 text-purple-400";
    default:
      return "border-[#30363d] bg-[#21262d] text-[#8b949e]";
  }
};

export function RepositoryDetailsPage() {
  const { repositoryId } = useParams<{ repositoryId: string }>();

  const [repository, setRepository] = useState<Repository | null>(null);
  const [pullRequests, setPullRequests] = useState<PullRequest[]>([]);

  const [loading, setLoading] = useState(true);
  const [pullRequestsLoading, setPullRequestsLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [pullRequestError, setPullRequestError] = useState<string | null>(null);

  const [selectedPullRequest, setSelectedPullRequest] =
    useState<PullRequest | null>(null);

  const [files, setFiles] = useState<PullRequestFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);

  const [filesLoading, setFilesLoading] = useState(false);
  const [filesError, setFilesError] = useState<string | null>(null);

  const [reviewJob, setReviewJob] = useState<ReviewJob | null>(null);

  const [reviewStarting, setReviewStarting] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  // Fetch repository and Pull Requests
  useEffect(() => {
    if (!repositoryId) {
      setError("Repository ID is missing.");
      setLoading(false);
      setPullRequestsLoading(false);
      return;
    }

    let cancelled = false;

    const fetchData = async () => {
      setLoading(true);
      setPullRequestsLoading(true);
      setError(null);
      setPullRequestError(null);

      try {
        const data = await getRepositoryById(repositoryId);

        if (!cancelled) {
          setRepository(data.repository);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to fetch repository details."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }

      try {
        const data = await getRepositoryPullRequests(repositoryId);

        if (!cancelled) {
          setPullRequests(data.pullRequests);
        }
      } catch (err) {
        if (!cancelled) {
          setPullRequestError(
            err instanceof Error
              ? err.message
              : "Failed to fetch Pull Requests."
          );
        }
      } finally {
        if (!cancelled) {
          setPullRequestsLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [repositoryId]);

  // Fetch changed files whenever a PR is selected
  useEffect(() => {
    if (!repositoryId || !selectedPullRequest) {
      setFiles([]);
      setSelectedFile(null);
      setFilesError(null);
      return;
    }

    let cancelled = false;

    const fetchFiles = async () => {
      setFilesLoading(true);
      setFilesError(null);
      setFiles([]);
      setSelectedFile(null);

      try {
        const data = await getPullRequestFiles(
          repositoryId,
          selectedPullRequest.number
        );

        if (!cancelled) {
          setFiles(data.files);
          setSelectedFile(data.files[0]?.filename ?? null);
        }
      } catch (err) {
        if (!cancelled) {
          setFilesError(
            err instanceof Error
              ? err.message
              : "Failed to fetch changed files."
          );
        }
      } finally {
        if (!cancelled) {
          setFilesLoading(false);
        }
      }
    };

    fetchFiles();

    return () => {
      cancelled = true;
    };
  }, [repositoryId, selectedPullRequest]);

  const handleStartReview = async (pullNumber: number) => {
    if (!repositoryId || reviewStarting) return;

    setReviewStarting(true);
    setReviewError(null);

    try {
      const response = await createPullRequestReview(
        repositoryId,
        pullNumber
      );

      setReviewJob({
        reviewId: response.reviewId,
        jobId: String(response.jobId),
        pullNumber,
        status: "queued",
        failedReason: null,
      });
    } catch (error) {
      setReviewError(
        error instanceof Error
          ? error.message
          : "Failed to start Pull Request review."
      );
    } finally {
      setReviewStarting(false);
    }
  };

  useEffect(() => {
    if (
      !reviewJob ||
      reviewJob.status === "completed" ||
      reviewJob.status === "failed"
    ) {
      return;
    }

    let cancelled = false;

    const checkStatus = async () => {
      try {
        const response = await getReviewJobStatus(reviewJob.jobId);

        if (cancelled) return;

        setReviewJob((current: ReviewJob | null) => {
          if (current?.jobId !== reviewJob.jobId) {
            return current;
          }

          return {
            ...current,
            status: response.status,
            failedReason: response.failedReason,
          };
        });
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to fetch review status:", error);
        }
      }
    };

    // Check immediately, then poll every 2 seconds.
    checkStatus();

    const intervalId = window.setInterval(checkStatus, 2000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [reviewJob?.jobId, reviewJob?.status]);

  const openCount = pullRequests.filter(
    (pr) => pr.state === "open"
  ).length;

  const closedCount = pullRequests.filter(
    (pr) => pr.state === "closed"
  ).length;

  const totalAdditions = files.reduce(
    (total, file) => total + file.additions,
    0
  );

  const totalDeletions = files.reduce(
    (total, file) => total + file.deletions,
    0
  );

  const currentFile = files.find(
    (file) => file.filename === selectedFile
  );

  if (loading) {
    return (
      <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-10 text-center">
        <p className="text-sm text-[#8b949e]">
          Loading repository details...
        </p>
      </div>
    );
  }

  if (error || !repository) {
    return (
      <div className="space-y-4">
        <Link
          to="/repositories"
          className="text-sm text-[#58a6ff] hover:underline"
        >
          ← Back to repositories
        </Link>

        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-5">
          <p className="text-sm text-red-400">
            {error || "Repository not found."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/repositories"
        className="inline-flex text-sm text-[#58a6ff] hover:underline"
      >
        ← Back to repositories
      </Link>

      {/* Repository header */}
      <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <p className="text-sm text-[#8b949e]">
              Repository
            </p>

            <h1 className="mt-1 break-all text-2xl font-semibold text-[#e6edf3]">
              {repository.fullName}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#8b949e]">
              <span>
                Default branch: {repository.defaultBranch || "Not specified"}
              </span>

              <span>
                Owner: {repository.owner}
              </span>

              <span
                className={`rounded-full border px-2.5 py-1 ${repository.isPrivate
                  ? "border-[#30363d] text-[#8b949e]"
                  : "border-[#238636]/40 text-[#3fb950]"
                  }`}
              >
                {repository.isPrivate ? "Private" : "Public"}
              </span>
            </div>
          </div>

          <a
            href={repository.htmlUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-md border border-[#30363d] bg-[#21262d] px-4 py-2 text-sm text-[#e6edf3] transition hover:bg-[#30363d]"
          >
            Open on GitHub ↗
          </a>
        </div>
      </section>

      {/* Pull Request statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-5">
          <p className="text-sm text-[#8b949e]">Total Pull Requests</p>
          <p className="mt-2 text-3xl font-semibold text-[#e6edf3]">
            {pullRequests.length}
          </p>
        </div>

        <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-5">
          <p className="text-sm text-[#8b949e]">Open</p>
          <p className="mt-2 text-3xl font-semibold text-[#3fb950]">
            {openCount}
          </p>
        </div>

        <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-5">
          <p className="text-sm text-[#8b949e]">Closed / Merged</p>
          <p className="mt-2 text-3xl font-semibold text-[#8b949e]">
            {closedCount}
          </p>
        </div>
      </section>

      {/* Pull Requests */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-[#e6edf3]">
            Pull Requests
          </h2>

          <p className="mt-1 text-sm text-[#8b949e]">
            Select a Pull Request to inspect its changed files.
          </p>
        </div>

        {pullRequestsLoading && (
          <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-10 text-center">
            <p className="text-sm text-[#8b949e]">
              Loading Pull Requests...
            </p>
          </div>
        )}

        {pullRequestError && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
            <p className="text-sm text-red-400">
              {pullRequestError}
            </p>
          </div>
        )}

        {!pullRequestsLoading &&
          !pullRequestError &&
          pullRequests.length === 0 && (
            <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-10 text-center">
              <h3 className="font-semibold text-[#e6edf3]">
                No Pull Requests found
              </h3>

              <p className="mt-2 text-sm text-[#8b949e]">
                This repository doesn't have any Pull Requests yet.
              </p>
            </div>
          )}

        {!pullRequestsLoading && pullRequests.length > 0 && (
          <div className="overflow-hidden rounded-lg border border-[#30363d] bg-[#161b22]">
            <div className="divide-y divide-[#30363d]">
              {pullRequests.map((pr) => (
                <div
                  key={pr.id}
                  className="flex flex-col justify-between gap-4 p-5 transition hover:bg-[#1c2128] sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <a
                      href={pr.htmlUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#58a6ff] hover:underline"
                    >
                      {pr.title}
                    </a>

                    <p className="mt-2 text-xs text-[#8b949e]">
                      #{pr.number} opened by {pr.author}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#8b949e]">
                      <span className="rounded bg-[#21262d] px-2 py-1">
                        {pr.headBranch}
                      </span>

                      <span>→</span>

                      <span className="rounded bg-[#21262d] px-2 py-1">
                        {pr.baseBranch}
                      </span>

                      {pr.draft && (
                        <span className="rounded border border-[#30363d] px-2 py-1">
                          Draft
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-3">
                    <span
                      className={`rounded-full border px-2.5 py-1 text-xs font-medium ${pr.state === "open"
                        ? "border-[#238636]/40 text-[#3fb950]"
                        : "border-[#30363d] text-[#8b949e]"
                        }`}
                    >
                      {pr.state === "open" ? "Open" : "Closed"}
                    </span>

                    <button
                      type="button"
                      disabled={
                        reviewStarting ||
                        (reviewJob !== null &&
                          reviewJob.status !== "completed" &&
                          reviewJob.status !== "failed")
                      }
                      onClick={() => handleStartReview(pr.number)}
                      className="rounded-md bg-[#238636] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#2ea043] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {reviewStarting
                        ? "Starting..."
                        : reviewJob?.pullNumber === pr.number &&
                          reviewJob.status !== "failed"
                          ? reviewJob.status === "completed"
                            ? "Review completed"
                            : reviewJob.status === "processing"
                              ? "Reviewing..."
                              : "Queued..."
                          : "Review PR"}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setSelectedPullRequest(
                          selectedPullRequest?.number === pr.number
                            ? null
                            : pr
                        )
                      }
                      className="rounded-md border border-[#30363d] bg-[#21262d] px-3 py-1.5 text-xs font-medium text-[#e6edf3] transition hover:bg-[#30363d]"
                    >
                      {selectedPullRequest?.number === pr.number
                        ? "Hide changes"
                        : "Review changes"}
                    </button>

                    <a
                      href={pr.htmlUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-md border border-[#30363d] px-3 py-1.5 text-xs text-[#e6edf3] hover:bg-[#30363d]"
                    >
                      View PR ↗
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Review Job Status */}
      {(reviewJob || reviewError) && (
        <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold text-[#e6edf3]">
                AI Code Review
              </h2>

              {reviewJob && (
                <p className="mt-1 text-xs text-[#8b949e]">
                  Pull Request #{reviewJob.pullNumber}
                  {" · "}Job ID: {reviewJob.jobId}
                </p>
              )}
            </div>

            {reviewJob && (
              <span
                className={`w-fit rounded-full border px-3 py-1 text-xs font-semibold ${reviewJob.status === "queued"
                  ? "border-[#d29922]/40 bg-[#d29922]/10 text-[#e3b341]"
                  : reviewJob.status === "processing"
                    ? "border-[#1f6feb]/40 bg-[#1f6feb]/10 text-[#58a6ff]"
                    : reviewJob.status === "completed"
                      ? "border-[#238636]/40 bg-[#238636]/10 text-[#3fb950]"
                      : "border-red-500/40 bg-red-500/10 text-red-400"
                  }`}
              >
                {reviewJob.status.toUpperCase()}
              </span>
            )}
          </div>

          {reviewError && (
            <p className="mt-4 text-sm text-red-400">
              {reviewError}
            </p>
          )}

          {reviewJob?.status === "queued" && (
            <p className="mt-4 text-sm text-[#8b949e]">
              Your review is waiting in the background queue.
            </p>
          )}

          {reviewJob?.status === "processing" && (
            <div className="mt-4">
              <p className="text-sm text-[#58a6ff]">
                Your Pull Request is being reviewed...
              </p>

              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#30363d]">
                <div className="h-full w-1/2 animate-pulse rounded-full bg-[#58a6ff]" />
              </div>
            </div>
          )}

          {reviewJob?.status === "completed" && (
            <div className="mt-4 space-y-3">
              <p className="text-sm text-[#3fb950]">
                Review job completed successfully!
              </p>

              <Link
                to={`/reviews/${reviewJob.reviewId}`}
                className="inline-flex rounded-md bg-[#238636] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2ea043]"
              >
                View Review Results
              </Link>
            </div>
          )}

          {reviewJob?.status === "failed" && (
            <p className="mt-4 text-sm text-red-400">
              Review failed: {reviewJob.failedReason || "Unknown error"}
            </p>
          )}
        </section>
      )}

      {/* Changed files panel */}
      {selectedPullRequest && (
        <section className="overflow-hidden rounded-lg border border-[#30363d] bg-[#161b22]">
          <div className="border-b border-[#30363d] p-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs text-[#8b949e]">
                  PULL REQUEST #{selectedPullRequest.number}
                </p>

                <h2 className="mt-1 text-lg font-semibold text-[#e6edf3]">
                  {selectedPullRequest.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedPullRequest(null)}
                className="self-start rounded-md border border-[#30363d] px-3 py-1.5 text-xs text-[#8b949e] hover:bg-[#21262d]"
              >
                Close
              </button>
            </div>
          </div>

          {filesLoading && (
            <div className="p-10 text-center">
              <p className="text-sm text-[#8b949e]">
                Loading changed files...
              </p>
            </div>
          )}

          {filesError && (
            <div className="m-5 rounded-lg border border-red-500/30 bg-red-500/10 p-4">
              <p className="text-sm text-red-400">{filesError}</p>
            </div>
          )}

          {!filesLoading && !filesError && files.length === 0 && (
            <div className="p-10 text-center">
              <p className="font-medium text-[#e6edf3]">
                No changed files found
              </p>
              <p className="mt-2 text-sm text-[#8b949e]">
                This Pull Request does not contain any files to display.
              </p>
            </div>
          )}

          {!filesLoading && !filesError && files.length > 0 && (
            <>
              {/* Change summary */}
              <div className="flex flex-wrap items-center gap-4 border-b border-[#30363d] px-5 py-3 text-xs">
                <span className="text-[#e6edf3]">
                  {files.length} changed files
                </span>

                <span className="text-[#3fb950]">
                  +{totalAdditions} additions
                </span>

                <span className="text-red-400">
                  -{totalDeletions} deletions
                </span>
              </div>

              {/* File selector and diff */}
              <div className="grid min-w-0 grid-cols-1 md:grid-cols-[260px_minmax(0,1fr)]">
                <aside className="border-b border-[#30363d] md:border-b-0 md:border-r">
                  <div className="border-b border-[#30363d] px-4 py-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[#8b949e]">
                      Changed files
                    </h3>
                  </div>

                  <div className="max-h-[500px] overflow-y-auto">
                    {files.map((file) => (
                      <button
                        type="button"
                        key={file.filename}
                        onClick={() => setSelectedFile(file.filename)}
                        className={`w-full border-b border-[#30363d] px-4 py-3 text-left transition ${selectedFile === file.filename
                          ? "bg-[#1f6feb]/10"
                          : "hover:bg-[#1c2128]"
                          }`}
                      >
                        <div className="flex items-start gap-2">
                          <span className="mt-0.5 text-xs text-[#8b949e]">
                            {file.status === "added"
                              ? "A"
                              : file.status === "removed"
                                ? "D"
                                : file.status === "renamed"
                                  ? "R"
                                  : "M"}
                          </span>

                          <div className="min-w-0 flex-1">
                            <p className="break-all text-xs text-[#e6edf3]">
                              {file.filename}
                            </p>

                            {file.previousFilename && (
                              <p className="mt-1 break-all text-[11px] text-[#8b949e]">
                                From: {file.previousFilename}
                              </p>
                            )}

                            <div className="mt-2 flex gap-2 text-[11px]">
                              <span className="text-[#3fb950]">
                                +{file.additions}
                              </span>

                              <span className="text-red-400">
                                -{file.deletions}
                              </span>

                              <span
                                className={`rounded border px-1.5 py-0.5 ${getFileStatusStyle(file.status)}`}
                              >
                                {file.status}
                              </span>
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </aside>

                {/* Selected file diff */}
                <div className="min-w-0">
                  {currentFile ? (
                    <>
                      <div className="flex flex-col justify-between gap-2 border-b border-[#30363d] px-4 py-3 sm:flex-row sm:items-center">
                        <p className="break-all text-sm font-medium text-[#e6edf3]">
                          {currentFile.filename}
                        </p>

                        <div className="flex gap-3 text-xs">
                          <span className="text-[#3fb950]">
                            +{currentFile.additions}
                          </span>

                          <span className="text-red-400">
                            -{currentFile.deletions}
                          </span>
                        </div>
                      </div>

                      {!currentFile.patch ? (
                        <div className="p-8 text-center">
                          <p className="text-sm text-[#8b949e]">
                            Diff preview is unavailable for this file.
                          </p>
                          <p className="mt-2 text-xs text-[#6e7681]">
                            GitHub may not provide a text patch for binary or
                            very large files.
                          </p>

                          <a
                            href={currentFile.blobUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-4 inline-block text-xs text-[#58a6ff] hover:underline"
                          >
                            Open file on GitHub ↗
                          </a>
                        </div>
                      ) : (
                        <div className="max-h-[650px] overflow-auto">
                          <table className="w-full border-collapse font-mono text-xs">
                            <tbody>
                              {parsePatch(currentFile.patch).map(
                                (line, index) => {
                                  if (line.type === "hunk") {
                                    return (
                                      <tr
                                        key={index}
                                        className="bg-[#1f2937] text-[#79c0ff]"
                                      >
                                        <td
                                          colSpan={3}
                                          className="whitespace-pre px-4 py-2"
                                        >
                                          {line.content}
                                        </td>
                                      </tr>
                                    );
                                  }

                                  if (line.type === "meta") {
                                    return (
                                      <tr
                                        key={index}
                                        className="bg-[#161b22] text-[#8b949e]"
                                      >
                                        <td
                                          colSpan={3}
                                          className="px-4 py-1"
                                        >
                                          {line.content}
                                        </td>
                                      </tr>
                                    );
                                  }

                                  const rowStyle =
                                    line.type === "addition"
                                      ? "bg-[#238636]/15"
                                      : line.type === "deletion"
                                        ? "bg-[#da3633]/15"
                                        : "";

                                  const textStyle =
                                    line.type === "addition"
                                      ? "text-[#3fb950]"
                                      : line.type === "deletion"
                                        ? "text-[#ff7b72]"
                                        : "text-[#c9d1d9]";

                                  const marker =
                                    line.type === "addition"
                                      ? "+"
                                      : line.type === "deletion"
                                        ? "-"
                                        : " ";

                                  return (
                                    <tr
                                      key={index}
                                      className={rowStyle}
                                    >
                                      <td className="w-10 select-none border-r border-[#30363d]/60 px-2 text-right text-[#6e7681]">
                                        {line.oldLine ?? ""}
                                      </td>

                                      <td className="w-10 select-none border-r border-[#30363d]/60 px-2 text-right text-[#6e7681]">
                                        {line.newLine ?? ""}
                                      </td>

                                      <td
                                        className={`whitespace-pre px-3 py-0.5 ${textStyle}`}
                                      >
                                        <span className="mr-2 select-none opacity-70">
                                          {marker}
                                        </span>
                                        {line.content || " "}
                                      </td>
                                    </tr>
                                  );
                                }
                              )}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="p-10 text-center text-sm text-[#8b949e]">
                      Select a file to view its diff.
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
