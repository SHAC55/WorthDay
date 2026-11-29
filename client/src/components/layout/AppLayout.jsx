import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth.js";
import useWorkspace from "../../hooks/useWorkspace.js";

/* ---------- Navigation config ---------- */

const icons = {
  overview: "M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10",
  tasks: "M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2",
  projects: "M3.5 7.5h6l2 2.5h9v8.5h-17zM3.5 7.5v-2h6l2 2.5",
  calendar: "M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4",
  finance: "M4 19.5h16M7 16v-5M12 16V6M17 16v-8",
  goals: "M12 20a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm0-4.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z",
};

const navGroups = [
  {
    title: "Workspace",
    items: [
      { label: "Overview", to: "/app", icon: "overview", end: true },
      { label: "Tasks", to: "/app/tasks", icon: "tasks" },
      { label: "Projects", to: "/app/projects", icon: "projects" },
      { label: "Calendar", to: "/app/calendar", icon: "calendar" },
    ],
  },
  {
    title: "Personal",
    items: [
      { label: "Finance", to: "/app/finance", icon: "finance" },
      { label: "Goals", to: "/app/goals", icon: "goals" },
    ],
  },
];

const allItems = navGroups.flatMap((group) => group.items);

const getPageTitle = (pathname) => {
  if (pathname.startsWith("/app/profile")) return "Profile";
  const match = allItems
    .filter((item) => !item.end && pathname.startsWith(item.to))
    .sort((a, b) => b.to.length - a.to.length)[0];
  return match ? match.label : "Overview";
};

/* ---------- Layout ---------- */

const AppLayout = () => {
  const { user, logout } = useAuth();

  const {
    workspaces,
    activeWorkspace,
    switchWorkspace,
    isLoading: workspaceLoading,
  } = useWorkspace();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [switchError, setSwitchError] = useState("");

  const navigate = useNavigate();
  const { pathname } = useLocation();

  const closeMobileMenu = () => setMobileMenuOpen(false);

  // Close the drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Lock page scroll and allow Escape while the drawer is open
  useEffect(() => {
    if (!mobileMenuOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileMenuOpen]);

  const handleProfileClick = () => {
    closeMobileMenu();
    navigate("/app/profile");
  };

  const handleWorkspaceChange = async (event) => {
    const workspaceId = event.target.value;

    if (!workspaceId || workspaceId === activeWorkspace?.id) {
      return;
    }

    try {
      setIsSwitching(true);
      setSwitchError("");

      await switchWorkspace(workspaceId);
    } catch (error) {
      setSwitchError(error.message || "Failed to switch workspace");
    } finally {
      setIsSwitching(false);
    }
  };

  const sidebarProps = {
    user,
    logout,
    workspaces,
    activeWorkspace,
    workspaceLoading,
    isSwitching,
    switchError,
    onWorkspaceChange: handleWorkspaceChange,
    onProfileClick: handleProfileClick,
  };

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-black/10 bg-white md:block">
        <SidebarContent {...sidebarProps} />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-black/10 bg-white/90 px-4 backdrop-blur md:hidden">
        <Brand size="text-lg" />

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation"
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-drawer"
          className="-mr-2 flex h-10 w-10 items-center justify-center rounded-lg text-gray-700 transition hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          >
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
      </header>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={closeMobileMenu}
            className="absolute inset-0 h-full w-full cursor-default bg-black/40"
          />

          <div
            id="mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="absolute inset-y-0 left-0 w-[18rem] max-w-[85vw] bg-white shadow-xl"
          >
            <SidebarContent {...sidebarProps} onClose={closeMobileMenu} />
          </div>
        </div>
      )}

      {/* Main column */}
      <div className="md:pl-64">
        <header className="sticky top-0 z-20 hidden h-14 items-center justify-between border-b border-black/10 bg-[var(--color-bg)]/85 px-8 backdrop-blur md:flex">
          <h1 className="font-heading text-base font-bold tracking-tight">
            {getPageTitle(pathname)}
          </h1>

          <span className="max-w-xs truncate text-sm text-gray-500">
            {activeWorkspace?.name || "Your workspace"}
          </span>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 md:px-8 md:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

/* ---------- Pieces ---------- */

const Brand = ({ size = "text-xl" }) => (
  <NavLink
    to="/app"
    className={`font-heading ${size} font-extrabold tracking-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black`}
  >
    Worthday<span className="text-[var(--color-accent)]">.</span>
  </NavLink>
);

const SidebarContent = ({
  user,
  logout,
  workspaces,
  activeWorkspace,
  workspaceLoading,
  isSwitching,
  switchError,
  onWorkspaceChange,
  onProfileClick,
  onClose,
}) => (
  <div className="flex h-full flex-col">
    <div className="flex h-14 shrink-0 items-center justify-between px-5">
      <Brand />

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation"
          className="-mr-2 flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 transition hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-black"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      )}
    </div>

    <div className="px-3 pb-2 pt-1">
      <WorkspaceSelector
        workspaces={workspaces}
        activeWorkspace={activeWorkspace}
        loading={workspaceLoading}
        switching={isSwitching}
        error={switchError}
        onChange={onWorkspaceChange}
      />
    </div>

    <nav
      aria-label="Main"
      className="flex-1 space-y-6 overflow-y-auto px-3 py-4"
    >
      {navGroups.map((group) => (
        <div key={group.title}>
          <p className="mb-1.5 px-3 text-xs font-medium text-gray-500">
            {group.title}
          </p>

          <ul className="space-y-0.5">
            {group.items.map((item) => (
              <li key={item.to}>
                <NavItem {...item} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>

    <div className="shrink-0 border-t border-black/10 p-3">
      <UserProfile
        user={user}
        logout={logout}
        onProfileClick={onProfileClick}
      />
    </div>
  </div>
);

/* Workspace selector */
const WorkspaceSelector = ({
  workspaces,
  activeWorkspace,
  loading,
  switching,
  error,
  onChange,
}) => {
  return (
    <div>
      <label htmlFor="workspace-select" className="sr-only">
        Current workspace
      </label>

      <div className="relative">
        <select
          id="workspace-select"
          value={activeWorkspace?.id || ""}
          onChange={onChange}
          disabled={loading || switching || workspaces.length === 0}
          className="w-full cursor-pointer appearance-none rounded-lg border border-black/10 bg-gray-50 py-2.5 pl-3 pr-9 text-sm font-semibold text-gray-900 outline-none transition hover:bg-gray-100 focus-visible:border-black focus-visible:bg-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <option value="">Loading workspaces…</option>
          ) : workspaces.length === 0 ? (
            <option value="">No workspaces available</option>
          ) : (
            workspaces.map((workspace) => (
              <option key={workspace.id} value={workspace.id}>
                {workspace.name}
              </option>
            ))
          )}
        </select>

        <svg
          viewBox="0 0 24 24"
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m7 10 5 5 5-5" />
        </svg>
      </div>

      {activeWorkspace && (
        <p className="mt-1.5 flex items-center justify-between px-1 text-xs text-gray-500">
          <span className="capitalize">{activeWorkspace.type}</span>
          <span>{activeWorkspace.role || "Member"}</span>
        </p>
      )}

      {switching && (
        <p className="mt-1.5 px-1 text-xs text-gray-500" role="status">
          Switching workspace…
        </p>
      )}

      {error && (
        <p className="mt-1.5 px-1 text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};

/* Navigation item */
const NavItem = ({ label, to, icon, end }) => {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-black ${
          isActive
            ? "bg-black/[0.06] font-semibold text-black"
            : "font-medium text-gray-600 hover:bg-black/[0.04] hover:text-black"
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span
              aria-hidden="true"
              className="absolute -left-3 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[var(--color-accent)]"
            />
          )}

          <svg
            viewBox="0 0 24 24"
            className={`h-[18px] w-[18px] shrink-0 ${
              isActive ? "text-black" : "text-gray-400 group-hover:text-gray-700"
            }`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d={icons[icon]} />
          </svg>

          {label}
        </>
      )}
    </NavLink>
  );
};

/* User profile */
const UserProfile = ({ user, logout, onProfileClick }) => {
  const initial = user?.name?.charAt(0)?.toUpperCase() || "U";

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={onProfileClick}
        className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-black/[0.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-black"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent)] text-sm font-bold text-black">
          {initial}
        </span>

        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">
            {user?.name || "User"}
          </span>
          <span className="block truncate text-xs text-gray-500">
            {user?.email || ""}
          </span>
        </span>
      </button>

      <button
        type="button"
        onClick={logout}
        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-gray-600 transition-colors hover:bg-black/[0.04] hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-black"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-[18px] w-[18px] text-gray-400"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M14 4.5h4.5v15H14M10 8l-4 4 4 4M6 12h9" />
        </svg>
        Sign out
      </button>
    </div>
  );
};

export default AppLayout;