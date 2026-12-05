
import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/auth.store";
import { Sidebar } from "./Sidebar";

export function DashboardLayout() {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const user = useAuthStore((state) => state.user);
    const logout = useAuthStore((state) => state.logout);

    const location = useLocation();

    const pageTitle =
        location.pathname === "/repositories"
            ? "Repositories"
            : "Overview";

    return (
        <div className="min-h-screen bg-[#0d1117] text-[#e6edf3]">

            {/* Sidebar */}
            <Sidebar
                isSidebarOpen={isSidebarOpen}
                setIsSidebarOpen={setIsSidebarOpen}
            />

            {/* Mobile Hamburger */}
            <button
                onClick={() => setIsSidebarOpen((prev) => !prev)}
                className="md:hidden fixed top-4 left-4 z-[60] rounded-lg border border-[#30363d] bg-[#161b22] p-3 hover:bg-[#21262d]"
                aria-label="Toggle sidebar"
                aria-expanded={isSidebarOpen}
            >
                <div className="flex flex-col gap-1.5">
                    <span className="h-0.5 w-6 rounded-full bg-[#e6edf3]" />
                    <span className="h-0.5 w-6 rounded-full bg-[#e6edf3]" />
                    <span className="h-0.5 w-6 rounded-full bg-[#e6edf3]" />
                </div>
            </button>

            {/* Main Content */}
            <div className="min-h-screen md:ml-72">

                {/* Navbar */}
                <nav className="flex h-20 items-center justify-between border-b border-[#30363d] px-6 pl-20 md:px-10">

                    <h2 className="text-lg font-semibold">
                        {pageTitle}
                    </h2>

                    <div className="flex items-center gap-4">
                        <span className="hidden text-sm text-[#8b949e] sm:block">
                            {user?.name || user?.email}
                        </span>

                        <button
                            onClick={logout}
                            className="rounded-md border border-[#30363d] bg-[#21262d] px-4 py-2 text-sm font-medium text-[#e6edf3] transition hover:bg-[#30363d]"
                        >
                            Logout
                        </button>
                    </div>
                </nav>

                {/* Child Page Content */}
                <main className="p-6 md:p-10">
                    <div className="mx-auto max-w-7xl">
                        <Outlet />
                    </div>
                </main>

            </div>
        </div>
    );
}
