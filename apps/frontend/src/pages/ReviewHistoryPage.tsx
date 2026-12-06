
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getReviewHistory } from "../services/review.service";
import type { ReviewHistoryItem } from "../types/review.types";

const statusStyles: Record<string, string> = {
    queued: "border-[#d29922]/40 bg-[#d29922]/10 text-[#e3b341]",
    processing: "border-[#1f6feb]/40 bg-[#1f6feb]/10 text-[#58a6ff]",
    completed: "border-[#238636]/40 bg-[#238636]/10 text-[#3fb950]",
    failed: "border-red-500/40 bg-red-500/10 text-red-400",
};

const formatDate = (value: string | null) => {
    if (!value) return "Not available";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "Not available"
        : date.toLocaleString();
};

export function ReviewHistoryPage() {
    const [reviews, setReviews] = useState<ReviewHistoryItem[]>([]);
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [refreshKey, setRefreshKey] = useState(0);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        const fetchReviews = async () => {
            setLoading(true);
            setError(null);

            try {
                const response = await getReviewHistory({
                    page,
                    limit: 10,
                    status: status || undefined,
                });

                if (cancelled) return;

                setReviews(response.reviews);
                setTotalPages(response.pagination.totalPages || 1);
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Failed to fetch review history."
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchReviews();

        return () => {
            cancelled = true;
        };
    }, [page, status, refreshKey]);

    const handleStatusChange = (
        event: React.ChangeEvent<HTMLSelectElement>
    ) => {
        setStatus(event.target.value);
        setPage(1);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-semibold text-[#e6edf3]">
                        Review History
                    </h1>
                    <p className="mt-1 text-sm text-[#8b949e]">
                        View and track your previous Pull Request reviews.
                    </p>
                </div>

                <select
                    value={status}
                    onChange={handleStatusChange}
                    className="rounded-md border border-[#30363d] bg-[#161b22] px-4 py-2 text-sm text-[#e6edf3] outline-none focus:border-[#2f81f7]"
                >
                    <option value="">All statuses</option>
                    <option value="QUEUED">Queued</option>
                    <option value="PROCESSING">Processing</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="FAILED">Failed</option>
                </select>
            </div>

            {loading && (
                <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-10 text-center">
                    <p className="text-sm text-[#8b949e]">
                        Loading review history...
                    </p>
                </div>
            )}

            {error && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-5">
                    <p className="text-sm text-red-400">{error}</p>
                    <button
                        onClick={() => setRefreshKey((current) => current + 1)}
                        className="mt-3 text-xs text-[#58a6ff] hover:underline"
                    >
                        Retry
                    </button>
                </div>
            )}

            {!loading && !error && reviews.length === 0 && (
                <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-12 text-center">
                    <h2 className="font-semibold text-[#e6edf3]">
                        No reviews found
                    </h2>
                    <p className="mt-2 text-sm text-[#8b949e]">
                        Start an AI review from one of your repository's Pull Requests.
                    </p>
                    <Link
                        to="/repositories"
                        className="mt-5 inline-block rounded-md bg-[#238636] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2ea043]"
                    >
                        Browse repositories
                    </Link>
                </div>
            )}

            {!loading && !error && reviews.length > 0 && (
                <>
                    <div className="overflow-hidden rounded-lg border border-[#30363d] bg-[#161b22]">
                        <div className="divide-y divide-[#30363d]">
                            {reviews.map((review) => {
                                const normalizedStatus = review.status.toLowerCase();

                                return (
                                    <div
                                        key={review.id}
                                        className="flex flex-col justify-between gap-4 p-5 transition hover:bg-[#1c2128] sm:flex-row sm:items-center"
                                    >
                                        <div className="min-w-0">
                                            <Link
                                                to={`/reviews/${review.id}`}
                                                className="font-medium text-[#58a6ff] hover:underline"
                                            >
                                                {review.repository.fullName} · PR #{review.pullNumber}
                                            </Link>

                                            <p className="mt-2 text-xs text-[#8b949e]">
                                                Created: {formatDate(review.createdAt)}
                                            </p>

                                            {review.completedAt && (
                                                <p className="mt-1 text-xs text-[#8b949e]">
                                                    Completed: {formatDate(review.completedAt)}
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex shrink-0 items-center gap-3">
                                            <span
                                                className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusStyles[normalizedStatus] ||
                                                    "border-[#30363d] text-[#8b949e]"
                                                    }`}
                                            >
                                                {normalizedStatus.toUpperCase()}
                                            </span>

                                            <Link
                                                to={`/reviews/${review.id}`}
                                                className="rounded-md border border-[#30363d] bg-[#21262d] px-3 py-2 text-xs font-medium text-[#e6edf3] hover:bg-[#30363d]"
                                            >
                                                View details
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex items-center justify-between">
                        <p className="text-xs text-[#8b949e]">
                            Page {page} of {totalPages}
                        </p>

                        <div className="flex gap-2">
                            <button
                                disabled={page <= 1}
                                onClick={() => setPage((current) => current - 1)}
                                className="rounded-md border border-[#30363d] px-3 py-2 text-xs text-[#e6edf3] hover:bg-[#21262d] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Previous
                            </button>

                            <button
                                disabled={page >= totalPages}
                                onClick={() => setPage((current) => current + 1)}
                                className="rounded-md border border-[#30363d] px-3 py-2 text-xs text-[#e6edf3] hover:bg-[#21262d] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
