
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth.js";
import useWorkspace from "../../hooks/useWorkspace.js";

const icons = {
  overview: "M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10",
  tasks: "M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2",
  projects: "M3.5 7.5h6l2 2.5h9v8.5h-17zM3.5 7.5v-2h6l2 2.5",
  calendar: "M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4",
  finance: "M4 19.5h16M7 16v-5M12 16V6M17 16v-8",
  goals: "M12 20a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm0-4.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7",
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

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") closeMobileMenu();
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

    if (!workspaceId || workspaceId === activeWorkspace?.id) return;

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
      {/* Desktop navigation rail */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[76px] flex-col items-center border-r border-[var(--color-border)] bg-[#F0F3EC] py-5 md:flex">
        <Brand />

        <div className="mt-8 w-full px-3">
          <WorkspaceSelector
            workspaces={workspaces}
            activeWorkspace={activeWorkspace}
            loading={workspaceLoading}
            switching={isSwitching}
            error={switchError}
            onChange={handleWorkspaceChange}
            compact
          />
        </div>

        <nav className="mt-9 flex flex-1 flex-col items-center gap-3">
          {navGroups.map((group) => (
            <div key={group.title} className="flex flex-col items-center gap-2">
              {group.items.map((item) => (
                <NavItem key={item.to} {...item} />
              ))}
              {group.title === "Workspace" && (
                <div className="my-3 h-px w-8 bg-black/10" />
              )}
            </div>
          ))}
        </nav>

        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={handleProfileClick}
            title="Profile"
            aria-label="Profile"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-accent)] text-sm font-bold text-black transition hover:scale-105"
          >
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </button>

          <button
            type="button"
            onClick={logout}
            title="Sign out"
            aria-label="Sign out"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-500 transition hover:bg-white hover:text-black"
          >
            <LogoutIcon />
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-bg)]/95 px-4 backdrop-blur md:hidden">
        <Brand />

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open navigation"
          aria-expanded={mobileMenuOpen}
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-gray-700 shadow-sm"
        >
          <MenuIcon />
        </button>
      </header>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={closeMobileMenu}
            className="absolute inset-0 h-full w-full bg-black/35"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw] bg-[#F7F7F4] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <Brand />
              <button
                type="button"
                onClick={closeMobileMenu}
                aria-label="Close navigation"
                className="rounded-xl p-2 hover:bg-white"
              >
                <CloseIcon />
              </button>
            </div>

            <div className="mt-7">
              <WorkspaceSelector
                workspaces={workspaces}
                activeWorkspace={activeWorkspace}
                loading={workspaceLoading}
                switching={isSwitching}
                error={switchError}
                onChange={handleWorkspaceChange}
              />
            </div>

            <nav className="mt-8 space-y-7">
              {navGroups.map((group) => (
                <div key={group.title}>
                  <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    {group.title}
                  </p>
                  <div className="space-y-1">
                    {group.items.map((item) => (
                      <MobileNavItem
                        key={item.to}
                        {...item}
                        onClick={closeMobileMenu}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </nav>

            <div className="absolute inset-x-5 bottom-5 border-t border-black/10 pt-4">
              <UserProfile
                user={user}
                logout={logout}
                onProfileClick={handleProfileClick}
              />
            </div>
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="md:pl-[76px]">
        <header className="sticky top-0 z-20 hidden h-[68px] items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-bg)]/90 px-8 backdrop-blur md:flex">
          <div>
            <h1 className="font-heading text-lg font-bold tracking-tight">
              {getPageTitle(pathname)}
            </h1>
            <p className="text-xs text-[var(--color-muted)]">
              {activeWorkspace?.name || "Your workspace"}
            </p>
          </div>

          <button
            type="button"
            onClick={handleProfileClick}
            className="flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-white py-1.5 pl-1.5 pr-3 transition hover:shadow-sm"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-accent)] text-sm font-bold">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </span>
            <span className="max-w-32 truncate text-sm font-semibold">
              {user?.name || "User"}
            </span>
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8 xl:px-10 md:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

/* Brand */
const Brand = () => (
  <NavLink
    to="/app"
    aria-label="Worthday home"
    className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#20231F] font-heading text-xl font-extrabold text-white shadow-sm"
  >
    W<span className="text-[#F4E45A]">.</span>
  </NavLink>
);

/* Workspace selector */
const WorkspaceSelector = ({
  workspaces,
  activeWorkspace,
  loading,
  switching,
  error,
  onChange,
  compact = false,
}) => (
  <div className="w-full">
    <label htmlFor={compact ? "workspace-select-desktop" : "workspace-select-mobile"} className="sr-only">
      Current workspace
    </label>

    <div className="relative">
      <select
        id={compact ? "workspace-select-desktop" : "workspace-select-mobile"}
        value={activeWorkspace?.id || ""}
        onChange={onChange}
        disabled={loading || switching || workspaces.length === 0}
        title={activeWorkspace?.name || "Workspace"}
        className={`w-full appearance-none rounded-xl border border-black/5 bg-white text-sm font-semibold text-gray-800 outline-none transition hover:bg-[#FAFAF7] focus:border-black/20 disabled:opacity-60 ${
          compact ? "h-10 cursor-pointer px-2 text-center text-xs" : "py-3 pl-3 pr-8"
        }`}
      >
        {loading ? (
          <option value="">Loading…</option>
        ) : workspaces.length === 0 ? (
          <option value="">No workspaces</option>
        ) : (
          workspaces.map((workspace) => (
            <option key={workspace.id} value={workspace.id}>
              {workspace.name}
            </option>
          ))
        )}
      </select>
      {!compact && (
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
          <ChevronIcon />
        </span>
      )}
    </div>

    {!compact && activeWorkspace && (
      <p className="mt-2 px-1 text-xs text-gray-500">
        {activeWorkspace.type} · {activeWorkspace.role || "Member"}
      </p>
    )}

    {error && (
      <p className="mt-1 text-xs text-red-600" role="alert">
        {error}
      </p>
    )}
  </div>
);

/* Desktop nav item */
const NavItem = ({ label, to, icon, end }) => (
  <NavLink
    to={to}
    end={end}
    title={label}
    aria-label={label}
    className={({ isActive }) =>
      `flex h-11 w-11 items-center justify-center rounded-2xl transition-all duration-200 ${
        isActive
          ? "bg-[#20231F] text-white shadow-sm"
          : "text-gray-500 hover:bg-white hover:text-gray-900"
      }`
    }
  >
    <svg
      viewBox="0 0 24 24"
      className="h-[21px] w-[21px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[icon]} />
    </svg>
  </NavLink>
);

/* Mobile nav item */
const MobileNavItem = ({ label, to, icon, end, onClick }) => (
  <NavLink
    to={to}
    end={end}
    onClick={onClick}
    className={({ isActive }) =>
      `flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
        isActive
          ? "bg-[#20231F] font-semibold text-white"
          : "font-medium text-gray-600 hover:bg-white"
      }`
    }
  >
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[icon]} />
    </svg>
    {label}
  </NavLink>
);

/* Mobile user profile */
const UserProfile = ({ user, logout, onProfileClick }) => (
  <div className="space-y-2">
    <button
      type="button"
      onClick={onProfileClick}
      className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-white"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent)] font-bold">
        {user?.name?.charAt(0)?.toUpperCase() || "U"}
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
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-gray-600 hover:bg-white"
    >
      <LogoutIcon />
      Sign out
    </button>
  </div>
);

/* Icons */
const MenuIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="m6 6 12 12M18 6 6 18" />
  </svg>
);

const ChevronIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="m7 10 5 5 5-5" />
  </svg>
);

const LogoutIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 4.5h4.5v15H14M10 8l-4 4 4 4M6 12h9" />
  </svg>
);

export default AppLayout;
