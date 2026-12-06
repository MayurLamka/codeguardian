
import { NavLink } from "react-router-dom";

interface SidebarProps {
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
}

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-3 text-sm font-medium transition ${
    isActive
      ? "border border-[#2f81f7]/20 bg-[#2f81f7]/10 text-[#58a6ff]"
      : "text-[#8b949e] hover:bg-[#161b22] hover:text-[#e6edf3]"
  }`;

export function Sidebar({
  isSidebarOpen,
  setIsSidebarOpen,
}: SidebarProps) {
  const closeSidebar = () => setIsSidebarOpen(false);

  return (
    <>
      {isSidebarOpen && (
        <div
          onClick={closeSidebar}
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
        />
      )}

      <aside
        className={`
          fixed left-0 top-0 z-50 flex h-screen w-72 flex-col
          border-r border-[#30363d] bg-[#0d1117] px-4 py-6
          transition-transform duration-300 ease-in-out
          ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0
        `}
      >
        <div className="mb-10 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#238636] text-lg font-bold text-white">
            CG
          </div>
          <span className="whitespace-nowrap text-xl font-semibold text-[#e6edf3]">
            CodeGuardian
          </span>
        </div>

        <nav className="flex flex-col gap-2">
          <NavLink to="/dashboard" end onClick={closeSidebar} className={navClass}>
            Overview
          </NavLink>

          <NavLink to="/repositories" end onClick={closeSidebar} className={navClass}>
            Repositories
          </NavLink>

          <NavLink to="/pull-requests" end onClick={closeSidebar} className={navClass}>
            Pull Requests
          </NavLink>

          <NavLink to="/reviews" end onClick={closeSidebar} className={navClass}>
            Review History
          </NavLink>
        </nav>

        <div className="mt-auto border-t border-[#30363d] pt-4">
          <NavLink
            to="/profile"
            onClick={closeSidebar}
            className="flex items-center gap-3 rounded-md px-3 py-3 transition hover:bg-[#161b22]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#30363d] font-semibold text-[#e6edf3]">
              CG
            </div>

            <div className="min-w-0">
              <p className="text-sm font-medium text-[#e6edf3]">
                User Profile
              </p>
              <p className="text-xs text-[#8b949e]">
                Manage account
              </p>
            </div>
          </NavLink>
        </div>
      </aside>
    </>
  );
}
