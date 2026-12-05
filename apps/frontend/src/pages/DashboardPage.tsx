
export function DashboardPage() {
    return (
        <>
            {/* Welcome */}
            <div className="mb-8">
                <h1 className="text-3xl font-semibold tracking-tight">
                    Welcome to CodeGuardian
                </h1>

                <p className="mt-2 text-[#8b949e]">
                    Monitor your repositories and AI-powered code reviews.
                </p>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {[
                    ["Total Repositories", "0", "Connected repositories", "text-[#58a6ff]"],
                    ["Pull Requests", "0", "Awaiting or completed reviews", "text-[#d2a8ff]"],
                    ["AI Reviews", "0", "Total reviews performed", "text-[#3fb950]"],
                    ["Issues Detected", "0", "Issues found by AI", "text-[#f85149]"],
                ].map(([title, value, description, color]) => (
                    <div
                        key={title}
                        className="rounded-lg border border-[#30363d] bg-[#161b22] p-6 transition hover:border-[#484f58]"
                    >
                        <p className="text-sm text-[#8b949e]">
                            {title}
                        </p>

                        <h2 className={`mt-3 text-3xl font-semibold ${color}`}>
                            {value}
                        </h2>

                        <p className="mt-2 text-xs text-[#8b949e]">
                            {description}
                        </p>
                    </div>
                ))}
            </div>

            {/* GitHub Integration */}
            <section className="mt-8 rounded-lg border border-[#30363d] bg-[#161b22] p-6 md:p-8">
                <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                    <div>
                        <div className="flex flex-wrap items-center gap-3">
                            <h2 className="text-xl font-semibold">
                                GitHub Integration
                            </h2>

                            <span className="rounded-full border border-[#d29922]/40 bg-[#d29922]/10 px-3 py-1 text-xs font-medium text-[#e3b341]">
                                Not Connected
                            </span>
                        </div>

                        <p className="mt-3 max-w-xl text-sm leading-6 text-[#8b949e]">
                            Connect your GitHub account to allow CodeGuardian
                            to access your repositories and automatically
                            review Pull Requests using AI.
                        </p>
                    </div>

                    <button
                        disabled
                        className="shrink-0 cursor-not-allowed rounded-md bg-[#238636] px-5 py-3 text-sm font-semibold text-white opacity-70"
                    >
                        Connect GitHub
                    </button>
                </div>
            </section>

            {/* Recent Activity */}
            <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-2">
                <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-6">
                    <h2 className="text-lg font-semibold">
                        Recent Pull Requests
                    </h2>

                    <div className="flex min-h-48 flex-col items-center justify-center text-center">
                        <p className="text-sm font-medium text-[#e6edf3]">
                            No Pull Requests yet
                        </p>

                        <p className="mt-2 text-sm text-[#8b949e]">
                            Connect a repository to see your Pull Requests here.
                        </p>
                    </div>
                </section>

                <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-6">
                    <h2 className="text-lg font-semibold">
                        Recent AI Reviews
                    </h2>

                    <div className="flex min-h-48 flex-col items-center justify-center text-center">
                        <p className="text-sm font-medium text-[#e6edf3]">
                            No AI reviews yet
                        </p>

                        <p className="mt-2 text-sm text-[#8b949e]">
                            Your completed code reviews will appear here.
                        </p>
                    </div>
                </section>
            </div>
        </>
    );
}
