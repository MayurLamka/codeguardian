
import { useCallback, useEffect, useState } from "react";
import { getRepositories } from "../services/repository.service";
import type { Repository } from "../types/repository.types";
import { Link } from "react-router-dom";
import {
    getGitHubInstallations,
    startGitHubInstallation,
    syncGitHubRepositories,
    type GitHubInstallation,
} from "../services/github.service";

export function RepositoriesPage() {
    const [repositories, setRepositories] = useState<Repository[]>([]);
    const [installations, setInstallations] = useState<GitHubInstallation[]>([]);
    const [loading, setLoading] = useState(true);
    const [connecting, setConnecting] = useState(false);
    const [syncingId, setSyncingId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState("");

    const fetchRepositories = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await getRepositories();
setRepositories(data.repositories);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to fetch repositories."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchInstallations = useCallback(async () => {
        try {
            const data = await getGitHubInstallations();
            setInstallations(data);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to fetch GitHub installations."
            );
        }
    }, []);

    const refreshData = useCallback(async () => {
        await Promise.all([fetchRepositories(), fetchInstallations()]);
    }, [fetchRepositories, fetchInstallations]);

    useEffect(() => {
        refreshData();
    }, [refreshData]);

    const handleConnectGitHub = async () => {
        try {
            setConnecting(true);
            setError(null);

            const url = await startGitHubInstallation();

            // Navigate to GitHub's App installation page.
            window.location.assign(url);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to start GitHub connection."
            );
            setConnecting(false);
        }
    };

    const handleSyncRepositories = async (installationId: string) => {
        try {
            setSyncingId(installationId);
            setError(null);

            await syncGitHubRepositories(installationId);

            await fetchRepositories();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to synchronize repositories."
            );
        } finally {
            setSyncingId(null);
        }
    };

    const filteredRepositories = repositories.filter((repo) =>
        repo.fullName.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-3xl font-semibold text-[#e6edf3]">
                        Repositories
                    </h1>
                    <p className="mt-2 text-sm text-[#8b949e]">
                        Connect GitHub and manage repositories for AI code reviews.
                    </p>
                </div>

                <div className="flex flex-wrap gap-3">
                    <button
                        onClick={refreshData}
                        disabled={loading}
                        className="rounded-md border border-[#30363d] bg-[#21262d] px-4 py-2 text-sm font-medium text-[#e6edf3] transition hover:bg-[#30363d] disabled:opacity-50"
                    >
                        {loading ? "Refreshing..." : "↻ Refresh"}
                    </button>

                    <button
                        onClick={handleConnectGitHub}
                        disabled={connecting}
                        className="rounded-md bg-[#238636] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#2ea043] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {connecting ? "Connecting..." : "+ Connect GitHub"}
                    </button>
                </div>
            </div>

            {/* Error Message */}
            {error && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
                    <p className="text-sm text-red-400">{error}</p>
                    <button
                        onClick={() => setError(null)}
                        className="mt-2 text-xs text-[#8b949e] hover:text-white"
                    >
                        Dismiss
                    </button>
                </div>
            )}

            {/* GitHub Installations */}
            <section className="space-y-3">
                <div>
                    <h2 className="text-lg font-semibold text-[#e6edf3]">
                        Connected GitHub Accounts
                    </h2>
                    <p className="mt-1 text-sm text-[#8b949e]">
                        Synchronize repositories from an installed GitHub App.
                    </p>
                </div>

                {installations.length === 0 ? (
                    <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-6">
                        <p className="font-medium text-[#e6edf3]">
                            No GitHub account connected
                        </p>
                        <p className="mt-2 text-sm text-[#8b949e]">
                            Connect your GitHub account to import repositories into
                            CodeGuardian.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {installations.map((installation) => (
                            <div
                                key={installation.id}
                                className="flex flex-col justify-between gap-4 rounded-lg border border-[#30363d] bg-[#161b22] p-5 sm:flex-row sm:items-center"
                            >
                                <div>
                                    <p className="font-semibold text-[#e6edf3]">
                                        {installation.accountLogin}
                                    </p>
                                    <p className="mt-1 text-xs text-[#8b949e]">
                                        {installation.accountType} account · Installation ID:{" "}
                                        {installation.installationId}
                                    </p>
                                </div>

                                <button
                                    onClick={() =>
                                        handleSyncRepositories(
                                            installation.installationId
                                        )
                                    }
                                    disabled={syncingId !== null}
                                    className="rounded-md border border-[#30363d] bg-[#21262d] px-4 py-2 text-sm text-[#e6edf3] transition hover:bg-[#30363d] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {syncingId === installation.installationId
                                        ? "Synchronizing..."
                                        : "↻ Sync Repositories"}
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Repository Search and Count */}
            <section className="space-y-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                        <h2 className="text-lg font-semibold text-[#e6edf3]">
                            Your Repositories
                        </h2>
                        <p className="mt-1 text-sm text-[#8b949e]">
                            {repositories.length} repositories synchronized
                        </p>
                    </div>

                    <input
                        type="text"
                        placeholder="Search repositories..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full rounded-md border border-[#30363d] bg-[#0d1117] px-4 py-2.5 text-sm text-[#e6edf3] outline-none placeholder:text-[#8b949e] focus:border-[#58a6ff] sm:max-w-md"
                    />
                </div>

                {/* Loading */}
                {loading && (
                    <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-10 text-center">
                        <p className="text-sm text-[#8b949e]">
                            Loading repositories...
                        </p>
                    </div>
                )}

                {/* Empty State */}
                {!loading && repositories.length === 0 && (
                    <div className="rounded-lg border border-[#30363d] bg-[#161b22] px-6 py-16 text-center">
                        <h3 className="text-lg font-semibold text-[#e6edf3]">
                            No repositories found
                        </h3>
                        <p className="mx-auto mt-2 max-w-md text-sm text-[#8b949e]">
                            Connect your GitHub account and synchronize your
                            repositories to get started.
                        </p>
                    </div>
                )}

                {/* Search Empty State */}
                {!loading &&
                    repositories.length > 0 &&
                    filteredRepositories.length === 0 && (
                        <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-10 text-center">
                            <p className="text-[#8b949e]">
                                No repositories match "{search}".
                            </p>
                        </div>
                    )}

                {/* Repository List */}
                {!loading && filteredRepositories.length > 0 && (
                    <div className="overflow-hidden rounded-lg border border-[#30363d] bg-[#161b22]">
                        <div className="divide-y divide-[#30363d]">
                            {filteredRepositories.map((repo) => (
                                <div
                                    key={repo.id}
                                    className="flex flex-col justify-between gap-4 px-5 py-5 transition hover:bg-[#1c2128] sm:flex-row sm:items-center"
                                >
                                    <div className="min-w-0">
                                        <Link
                                            to={`/repositories/${repo.id}`}
                                            className="font-semibold text-[#58a6ff] hover:underline"
                                        >
                                            {repo.name}
                                        </Link>

                                        <p className="mt-1 break-all text-xs text-[#8b949e]">
                                            {repo.fullName}
                                        </p>

                                        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#8b949e]">
                                            <span>
                                                Branch: {repo.defaultBranch || "Not specified"}
                                            </span>
                                            <span>Owner: {repo.owner}</span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <span
                                            className={`rounded-full border px-2.5 py-1 text-xs font-medium ${repo.isPrivate
                                                    ? "border-[#30363d] text-[#8b949e]"
                                                    : "border-[#238636]/40 text-[#3fb950]"
                                                }`}
                                        >
                                            {repo.isPrivate ? "Private" : "Public"}
                                        </span>

                                        <a
                                            href={repo.htmlUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="rounded-md border border-[#30363d] px-3 py-1.5 text-xs text-[#e6edf3] hover:bg-[#30363d]"
                                        >
                                            GitHub ↗
                                        </a>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </section>
        </div>
    );
}
