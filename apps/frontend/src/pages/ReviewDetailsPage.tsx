
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getReviewById } from "../services/review.service";
import type { ReviewHistoryItem } from "../types/review.types";

const formatDate = (value: string | null) => {
  if (!value) return "Not available";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleString();
};

export function ReviewDetailsPage() {
  const { reviewId } = useParams<{ reviewId: string }>();

  const [review, setReview] = useState<ReviewHistoryItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  const result = review.result;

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
            <p className="text-sm text-[#8b949e]">AI Code Review</p>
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
        <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-5">
          <p className="text-xs text-[#8b949e]">Created</p>
          <p className="mt-2 text-sm text-[#e6edf3]">
            {formatDate(review.createdAt)}
          </p>
        </div>

        <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-5">
          <p className="text-xs text-[#8b949e]">Started</p>
          <p className="mt-2 text-sm text-[#e6edf3]">
            {formatDate(review.startedAt)}
          </p>
        </div>

        <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-5">
          <p className="text-xs text-[#8b949e]">Completed</p>
          <p className="mt-2 text-sm text-[#e6edf3]">
            {formatDate(review.completedAt)}
          </p>
        </div>
      </section>

      {review.failedReason && (
        <section className="rounded-lg border border-red-500/30 bg-red-500/10 p-5">
          <h2 className="font-semibold text-red-400">Review failed</h2>
          <p className="mt-2 break-words text-sm text-red-300">
            {review.failedReason}
          </p>
        </section>
      )}

      <section className="overflow-hidden rounded-lg border border-[#30363d] bg-[#161b22]">
        <div className="border-b border-[#30363d] p-5">
          <h2 className="font-semibold text-[#e6edf3]">
            Review Result
          </h2>
          <p className="mt-1 text-xs text-[#8b949e]">
            Saved output from the review worker.
          </p>
        </div>

        <div className="p-5">
          {result == null ? (
            <p className="text-sm text-[#8b949e]">
              No review result is available yet.
            </p>
          ) : (
            <pre className="max-h-[650px] overflow-auto whitespace-pre-wrap break-words rounded-md border border-[#30363d] bg-[#0d1117] p-4 text-xs leading-6 text-[#c9d1d9]">
              {JSON.stringify(result, null, 2)}
            </pre>
          )}
        </div>
      </section>
    </div>
  );
}
