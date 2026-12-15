
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { getReviewById } from "../services/review.service";

import type {
  FindingSeverity,
  ReviewHistoryItem,
  ReviewResult,
  StaticFinding,
} from "../types/review.types";

type SeverityFilter = "all" | FindingSeverity;
type ToolFilter = "all" | string;

const formatDate = (value: string | null) => {
  if (!value) return "Not available";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleString();
};

const isRecord = (
  value: unknown
): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null && !Array.isArray(value);
};

const isSeverity = (value: unknown): value is FindingSeverity => {
  return value === "error" || value === "warning" || value === "info";
};

const parseFinding = (value: unknown): StaticFinding | null => {
  if (!isRecord(value)) return null;

  if (
    typeof value.tool !== "string" ||
    typeof value.message !== "string" ||
    typeof value.filename !== "string" ||
    !isSeverity(value.severity)
  ) {
    return null;
  }

  return {
    tool: value.tool,
    ruleId: typeof value.ruleId === "string" ? value.ruleId : null,
    severity: value.severity,
    message: value.message,
    filename: value.filename,
    line: typeof value.line === "number" ? value.line : null,
    column: typeof value.column === "number" ? value.column : null,
    ...(isRecord(value.metadata) ? { metadata: value.metadata } : {}),
  };
};

const parseReviewResult = (value: unknown): ReviewResult | null => {
  if (!isRecord(value) || !isRecord(value.staticAnalysis)) {
    return null;
  }

  const analysis = value.staticAnalysis;

  const findings = Array.isArray(analysis.findings)
    ? analysis.findings
        .map(parseFinding)
        .filter((finding): finding is StaticFinding => finding !== null)
    : [];

  return {
    success: typeof value.success === "boolean" ? value.success : undefined,
    message: typeof value.message === "string" ? value.message : undefined,
    reviewId: typeof value.reviewId === "string" ? value.reviewId : undefined,
    repositoryId:
      typeof value.repositoryId === "string"
        ? value.repositoryId
        : undefined,
    pullNumber:
      typeof value.pullNumber === "number" ? value.pullNumber : undefined,
    staticAnalysis: {
      tools: Array.isArray(analysis.tools)
        ? analysis.tools.filter(
            (tool): tool is string => typeof tool === "string"
          )
        : [],
      totalFindings: findings.length,
      errors: findings.filter((finding) => finding.severity === "error").length,
      warnings: findings.filter(
        (finding) => finding.severity === "warning"
      ).length,
      info: findings.filter((finding) => finding.severity === "info").length,
      findings,
    },
  };
};

const severityStyles: Record<FindingSeverity, string> = {
  error: "border-red-500/30 bg-red-500/10 text-red-400",
  warning: "border-yellow-500/30 bg-yellow-500/10 text-yellow-400",
  info: "border-blue-500/30 bg-blue-500/10 text-blue-400",
};

const severityLabels: Record<FindingSeverity, string> = {
  error: "Error",
  warning: "Warning",
  info: "Info",
};

function FindingCard({ finding }: { finding: StaticFinding }) {
  const metadata = finding.metadata;

  const cwe = metadata?.cwe;
  const owasp = metadata?.owasp;
  const references = metadata?.references;

  const confidence =
    typeof metadata?.confidence === "string"
      ? metadata.confidence
      : null;

  const category =
    typeof metadata?.category === "string"
      ? metadata.category
      : null;

  const securityDetails =
    category ||
    (Array.isArray(cwe) && cwe.length > 0) ||
    (Array.isArray(owasp) && owasp.length > 0) ||
    confidence ||
    (Array.isArray(references) && references.length > 0);

  return (
    <article className="rounded-lg border border-[#30363d] bg-[#161b22]">
      <div className="space-y-4 p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <p className="break-all text-sm font-semibold text-[#e6edf3]">
              {finding.filename}
            </p>

            <p className="mt-1 text-xs text-[#8b949e]">
              {finding.line !== null ? `Line ${finding.line}` : "Line unavailable"}
              {finding.column !== null ? ` · Column ${finding.column}` : ""}
            </p>
          </div>

          <span
            className={`w-fit shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${
              severityStyles[finding.severity]
            }`}
          >
            {severityLabels[finding.severity]}
          </span>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-[#30363d] bg-[#0d1117] px-2 py-1 text-xs text-[#c9d1d9]">
              {finding.tool}
            </span>

            {finding.ruleId && (
              <span className="break-all text-xs text-[#8b949e]">
                {finding.ruleId}
              </span>
            )}
          </div>

          <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-[#c9d1d9]">
            {finding.message}
          </p>
        </div>

        {securityDetails && (
          <div className="space-y-3 rounded-md border border-[#30363d] bg-[#0d1117] p-4">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-[#8b949e]">
              Security details
            </h4>

            <div className="grid gap-3 sm:grid-cols-2">
              {category && (
                <div>
                  <p className="text-xs text-[#8b949e]">Category</p>
                  <p className="mt-1 text-sm text-[#e6edf3]">{category}</p>
                </div>
              )}

              {confidence && (
                <div>
                  <p className="text-xs text-[#8b949e]">Confidence</p>
                  <p className="mt-1 text-sm capitalize text-[#e6edf3]">
                    {confidence.toLowerCase()}
                  </p>
                </div>
              )}

              {typeof metadata?.likelihood === "string" && (
                <div>
                  <p className="text-xs text-[#8b949e]">Likelihood</p>
                  <p className="mt-1 text-sm text-[#e6edf3]">
                    {metadata.likelihood}
                  </p>
                </div>
              )}

              {typeof metadata?.impact === "string" && (
                <div>
                  <p className="text-xs text-[#8b949e]">Impact</p>
                  <p className="mt-1 text-sm text-[#e6edf3]">
                    {metadata.impact}
                  </p>
                </div>
              )}
            </div>

            {Array.isArray(cwe) && cwe.length > 0 && (
              <div>
                <p className="text-xs text-[#8b949e]">CWE</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {cwe.map((item, index) => (
                    <span
                      key={`${item}-${index}`}
                      className="rounded-md border border-[#30363d] px-2 py-1 text-xs text-[#c9d1d9]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {Array.isArray(owasp) && owasp.length > 0 && (
              <div>
                <p className="text-xs text-[#8b949e]">OWASP</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {owasp.map((item, index) => (
                    <span
                      key={`${item}-${index}`}
                      className="rounded-md border border-[#30363d] px-2 py-1 text-xs text-[#c9d1d9]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {Array.isArray(references) && references.length > 0 && (
              <div>
                <p className="text-xs text-[#8b949e]">References</p>
                <ul className="mt-2 space-y-2">
                  {references.map((reference, index) => {
                    if (typeof reference !== "string") return null;

                    let validUrl = false;

                    try {
                      const url = new URL(reference);
                      validUrl =
                        url.protocol === "https:" || url.protocol === "http:";
                    } catch {
                      validUrl = false;
                    }

                    return (
                      <li key={`${reference}-${index}`}>
                        {validUrl ? (
                          <a
                            href={reference}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="break-all text-xs text-[#58a6ff] hover:underline"
                          >
                            {reference}
                          </a>
                        ) : (
                          <span className="break-all text-xs text-[#c9d1d9]">
                            {reference}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export function ReviewDetailsPage() {
  const { reviewId } = useParams<{ reviewId: string }>();

  const [review, setReview] = useState<ReviewHistoryItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [severityFilter, setSeverityFilter] =
    useState<SeverityFilter>("all");

  const [toolFilter, setToolFilter] = useState<ToolFilter>("all");

  useEffect(() => {
    if (!reviewId) {
      setError("Review ID is missing.");
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetchReview = async () => {
      setLoading(true);
      setError(null);
      setReview(null);

      try {
        const response = await getReviewById(reviewId);

        if (!cancelled) {
          setReview(response.review);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to fetch review details."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchReview();

    return () => {
      cancelled = true;
    };
  }, [reviewId]);

  const result = useMemo(
    () => (review ? parseReviewResult(review.result) : null),
    [review]
  );

  const analysis = result?.staticAnalysis;
  const findings = analysis?.findings ?? [];

  const tools = useMemo(
    () => [...new Set(findings.map((finding) => finding.tool))],
    [findings]
  );

  const filteredFindings = useMemo(
    () =>
      findings.filter((finding) => {
        const matchesSeverity =
          severityFilter === "all" ||
          finding.severity === severityFilter;

        const matchesTool =
          toolFilter === "all" || finding.tool === toolFilter;

        return matchesSeverity && matchesTool;
      }),
    [findings, severityFilter, toolFilter]
  );

  const counts = useMemo(
    () => ({
      errors: findings.filter((finding) => finding.severity === "error").length,
      warnings: findings.filter(
        (finding) => finding.severity === "warning"
      ).length,
      info: findings.filter((finding) => finding.severity === "info").length,
      total: findings.length,
    }),
    [findings]
  );

  if (loading) {
    return (
      <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-10 text-center">
        <p className="text-sm text-[#8b949e]">
          Loading review details...
        </p>
      </div>
    );
  }

  if (error || !review) {
    return (
      <div className="space-y-4">
        <Link
          to="/reviews"
          className="text-sm text-[#58a6ff] hover:underline"
        >
          ← Back to review history
        </Link>

        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-5">
          <p className="text-sm text-red-400">
            {error || "Review not found."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/reviews"
        className="inline-flex text-sm text-[#58a6ff] hover:underline"
      >
        ← Back to review history
      </Link>

      <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <p className="text-sm text-[#8b949e]">Code Review</p>
            <h1 className="mt-1 break-all text-2xl font-semibold text-[#e6edf3]">
              {review.repository.fullName}
            </h1>
            <p className="mt-2 text-sm text-[#8b949e]">
              Pull Request #{review.pullNumber}
            </p>
          </div>

          <span className="w-fit rounded-full border border-[#30363d] px-3 py-1 text-xs font-semibold text-[#e6edf3]">
            {review.status.toUpperCase()}
          </span>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "Created", value: review.createdAt },
          { label: "Started", value: review.startedAt },
          { label: "Completed", value: review.completedAt },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-lg border border-[#30363d] bg-[#161b22] p-5"
          >
            <p className="text-xs text-[#8b949e]">{item.label}</p>
            <p className="mt-2 text-sm text-[#e6edf3]">
              {formatDate(item.value)}
            </p>
          </div>
        ))}
      </section>

      {review.failedReason && (
        <section className="rounded-lg border border-red-500/30 bg-red-500/10 p-5">
          <h2 className="font-semibold text-red-400">Review failed</h2>
          <p className="mt-2 break-words text-sm text-red-300">
            {review.failedReason}
          </p>
        </section>
      )}

      {analysis ? (
        <>
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-[#e6edf3]">
                Static Analysis Summary
              </h2>
              <p className="mt-1 text-sm text-[#8b949e]">
                Findings detected by automated code-analysis tools.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                {
                  label: "Total Findings",
                  value: counts.total,
                  style: "text-[#e6edf3]",
                },
                {
                  label: "Errors",
                  value: counts.errors,
                  style: "text-red-400",
                },
                {
                  label: "Warnings",
                  value: counts.warnings,
                  style: "text-yellow-400",
                },
                {
                  label: "Info",
                  value: counts.info,
                  style: "text-blue-400",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg border border-[#30363d] bg-[#161b22] p-5"
                >
                  <p className="text-xs text-[#8b949e]">{item.label}</p>
                  <p className={`mt-2 text-2xl font-semibold ${item.style}`}>
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5">
            <h3 className="font-semibold text-[#e6edf3]">
              Analysis Tools
            </h3>

            <div className="mt-4 flex flex-wrap gap-2">
              {analysis.tools.map((tool) => {
                const toolCount = findings.filter(
                  (finding) => finding.tool === tool
                ).length;

                return (
                  <span
                    key={tool}
                    className="rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-xs text-[#c9d1d9]"
                  >
                    {tool}
                    <span className="ml-2 text-[#8b949e]">
                      {toolCount} findings
                    </span>
                  </span>
                );
              })}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-semibold text-[#e6edf3]">
                  Findings
                </h2>
                <p className="mt-1 text-sm text-[#8b949e]">
                  Showing {filteredFindings.length} of {counts.total} findings
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSeverityFilter("all");
                  setToolFilter("all");
                }}
                className="w-fit rounded-md border border-[#30363d] px-3 py-2 text-xs text-[#c9d1d9] hover:bg-[#21262d]"
              >
                Clear filters
              </button>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex-1">
                <label
                  htmlFor="severity-filter"
                  className="mb-2 block text-xs text-[#8b949e]"
                >
                  Filter by severity
                </label>
                <select
                  id="severity-filter"
                  value={severityFilter}
                  onChange={(event) =>
                    setSeverityFilter(event.target.value as SeverityFilter)
                  }
                  className="w-full rounded-md border border-[#30363d] bg-[#161b22] px-3 py-2 text-sm text-[#e6edf3] outline-none focus:border-[#58a6ff]"
                >
                  <option value="all">All severities</option>
                  <option value="error">Errors</option>
                  <option value="warning">Warnings</option>
                  <option value="info">Info</option>
                </select>
              </div>

              <div className="flex-1">
                <label
                  htmlFor="tool-filter"
                  className="mb-2 block text-xs text-[#8b949e]"
                >
                  Filter by tool
                </label>
                <select
                  id="tool-filter"
                  value={toolFilter}
                  onChange={(event) => setToolFilter(event.target.value)}
                  className="w-full rounded-md border border-[#30363d] bg-[#161b22] px-3 py-2 text-sm text-[#e6edf3] outline-none focus:border-[#58a6ff]"
                >
                  <option value="all">All tools</option>
                  {tools.map((tool) => (
                    <option key={tool} value={tool}>
                      {tool}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filteredFindings.length === 0 ? (
              <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-8 text-center">
                <p className="text-sm text-[#8b949e]">
                  No findings match the selected filters.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredFindings.map((finding, index) => (
                  <FindingCard
                    key={`${finding.tool}-${finding.filename}-${finding.line}-${finding.ruleId}-${index}`}
                    finding={finding}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-6">
          <h2 className="font-semibold text-[#e6edf3]">Review Result</h2>
          <p className="mt-2 text-sm text-[#8b949e]">
            {review.result == null
              ? "No review result is available yet."
              : "This review does not contain structured static-analysis findings."}
          </p>
        </section>
      )}
    </div>
  );
}
