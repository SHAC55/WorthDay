
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import useWorkspace from "../../../hooks/useWorkspace.js";
import { getWorkspaceTasks } from "../../../services/task.service.js";

const DashboardPage = () => {
  const {
    activeWorkspace,
    createNewWorkspace,
    updateExistingWorkspace,
    deleteExistingWorkspace,
    isLoading,
  } = useWorkspace();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const [name, setName] = useState("");
  const [type, setType] = useState("PERSONAL");
  const [currency, setCurrency] = useState("INR");

  const [editName, setEditName] = useState("");
  const [editType, setEditType] = useState("PERSONAL");
  const [editCurrency, setEditCurrency] = useState("INR");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [error, setError] = useState("");
  const [editError, setEditError] = useState("");
  const [deleteError, setDeleteError] = useState("");

  // Dashboard task data
  const [dashboardTasks, setDashboardTasks] = useState([]);
  const [isTasksLoading, setIsTasksLoading] = useState(false);

  // Fetch tasks whenever the active workspace changes
  useEffect(() => {
    let isMounted = true;

    const fetchDashboardTasks = async () => {
      if (!activeWorkspace?.id) {
        setDashboardTasks([]);
        return;
      }

      try {
        setIsTasksLoading(true);

        const response = await getWorkspaceTasks(activeWorkspace.id);

        // Supports both direct arrays and wrapped API responses
        const taskData =
          response?.data?.tasks ??
          response?.data ??
          response?.tasks ??
          response;

        if (isMounted) {
          setDashboardTasks(Array.isArray(taskData) ? taskData : []);
        }
      } catch (err) {
        console.error("Dashboard task loading error:", err);

        if (isMounted) {
          setDashboardTasks([]);
          toast.error("Failed to load dashboard tasks.");
        }
      } finally {
        if (isMounted) {
          setIsTasksLoading(false);
        }
      }
    };

    fetchDashboardTasks();

    return () => {
      isMounted = false;
    };
  }, [activeWorkspace?.id]);

  // Today's tasks include overdue and due-today tasks
  const todayTasks = useMemo(() => {
    const now = new Date();

    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    const endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 59, 999);

    return dashboardTasks
      .filter((task) => {
        if (
          task.status === "COMPLETED" ||
          !task.dueDate
        ) {
          return false;
        }

        const dueDate = new Date(task.dueDate);

        return (
          !Number.isNaN(dueDate.getTime()) &&
          dueDate <= endOfToday
        );
      })
      .sort((a, b) => {
        return new Date(a.dueDate) - new Date(b.dueDate);
      })
      .slice(0, 3);
  }, [dashboardTasks]);

  // Create workspace
  const handleCreateWorkspace = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      setError("Workspace name is required.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");

      await createNewWorkspace({
        name: name.trim(),
        type,
        currency,
      });

      setName("");
      setType("PERSONAL");
      setCurrency("INR");
      setShowCreateModal(false);

      toast.success("Workspace created successfully.");
    } catch (err) {
      console.error("Workspace creation error:", err);

      if (err.response?.status === 403) {
        setShowCreateModal(false);
        setShowUpgradeModal(true);
      } else {
        const message =
          err.response?.data?.message ||
          "Failed to create workspace.";

        setError(message);
        toast.error(message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Open edit modal
  const openEditModal = () => {
    if (!activeWorkspace) return;

    setEditName(activeWorkspace.name || "");
    setEditType(activeWorkspace.type || "PERSONAL");
    setEditCurrency(activeWorkspace.currency || "INR");

    setEditError("");
    setShowEditModal(true);
  };

  // Update workspace
  const handleUpdateWorkspace = async (e) => {
    e.preventDefault();

    if (!editName.trim()) {
      setEditError("Workspace name is required.");
      return;
    }

    if (!activeWorkspace?.id) {
      setEditError("No active workspace selected.");
      return;
    }

    try {
      setIsUpdating(true);
      setEditError("");

      await updateExistingWorkspace(activeWorkspace.id, {
        name: editName.trim(),
        type: editType,
        currency: editCurrency,
      });

      setShowEditModal(false);
      toast.success("Workspace updated successfully.");
    } catch (err) {
      console.error("Workspace update error:", err);

      const message =
        err.response?.data?.message ||
        "Failed to update workspace.";

      setEditError(message);
      toast.error(message);
    } finally {
      setIsUpdating(false);
    }
  };

  // Delete workspace
  const handleDeleteWorkspace = async () => {
    if (!activeWorkspace?.id) return;

    try {
      setIsDeleting(true);
      setDeleteError("");

      await deleteExistingWorkspace(activeWorkspace.id);

      setShowDeleteModal(false);
      toast.success("Workspace deleted successfully.");
    } catch (err) {
      console.error("Workspace deletion error:", err);

      const message =
        err.response?.data?.message ||
        "Failed to delete workspace.";

      setDeleteError(message);
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  };

  const formatDueDate = (date) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });
  };

  return (
    <div className="space-y-8">

      {/* Dashboard Header */}
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-[var(--color-muted)]">
            {new Intl.DateTimeFormat("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            }).format(new Date())}
          </p>

          <h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
            Make today count<span className="text-[#B6D9C9]">.</span>
          </h2>

          <p className="mt-2 text-sm text-[var(--color-muted)]">
            A little progress every day adds up.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError("");
            setShowCreateModal(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#20231F] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-black"
        >
          <span className="text-lg leading-none">+</span>
          Create workspace
        </button>
      </section>

      {/* Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Tasks completed"
          value="—"
          description="Task statistics coming soon"
          background="bg-[#F2DDE1]"
          icon="✓"
        />

        <SummaryCard
          title="Active projects"
          value="—"
          description="Project statistics coming soon"
          background="bg-[#DDD8F4]"
          icon="▦"
        />

        <SummaryCard
          title="Monthly income"
          value="—"
          description="Finance data coming soon"
          background="bg-[#F5E7C8]"
          icon="↗"
        />

        <SummaryCard
          title="Monthly expenses"
          value="—"
          description="Finance data coming soon"
          background="bg-[#DCEBF4]"
          icon="↘"
        />
      </section>

      {/* Dashboard Content */}
      <section className="grid gap-5 xl:grid-cols-3">

        {/* Today's Tasks */}
        <div className="rounded-[26px] border border-[var(--color-border)] bg-white p-5 sm:p-7 xl:col-span-2">

          <div className="mb-7 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                Stay organised
              </p>

              <h3 className="mt-1 font-heading text-xl font-bold">
                Today's tasks
              </h3>
            </div>

            <a
              href="/app/tasks"
              className="rounded-xl bg-[#F4E45A] px-4 py-2.5 text-xs font-bold text-[#29291D] transition hover:bg-[#EBDD48]"
            >
              View all
            </a>
          </div>

          <div className="min-h-[220px] rounded-2xl bg-[#F7F7F4] p-4 sm:p-5">

            {isTasksLoading ? (
              <div className="flex min-h-[180px] items-center justify-center">
                <p className="text-sm text-[var(--color-muted)]">
                  Loading your tasks...
                </p>
              </div>
            ) : !activeWorkspace ? (
              <div className="flex min-h-[180px] flex-col items-center justify-center text-center">
                <h4 className="text-base font-bold text-[#292D28]">
                  No workspace selected
                </h4>

                <p className="mt-2 text-sm text-[var(--color-muted)]">
                  Select a workspace to see your tasks.
                </p>
              </div>
            ) : todayTasks.length > 0 ? (
              <div className="space-y-3">

                {todayTasks.map((task) => {
                  const isOverdue =
                    new Date(task.dueDate) < new Date();

                  return (
                    <a
                      key={task.id}
                      href={`/app/tasks/${task.id}`}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-black/5 bg-white p-4 transition hover:border-black/10 hover:shadow-sm sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <h4 className="truncate text-sm font-semibold text-[#292D28]">
                          {task.title}
                        </h4>

                        <p className="mt-1 text-xs text-[var(--color-muted)]">
                          Due {formatDueDate(task.dueDate)}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">

                        <span className="rounded-lg bg-[#F5E7C8] px-2.5 py-1 text-xs font-semibold text-[#806B3F]">
                          {task.priority}
                        </span>

                        <span
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                            isOverdue
                              ? "bg-red-50 text-red-600"
                              : "bg-[#E3F1E9] text-[#527665]"
                          }`}
                        >
                          {isOverdue ? "Overdue" : "Due today"}
                        </span>

                      </div>
                    </a>
                  );
                })}

              </div>
            ) : (
              <div className="flex min-h-[180px] flex-col items-center justify-center text-center">

                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E5EDE5] text-2xl text-[#496B54]">
                  ✓
                </div>

                <h4 className="mt-4 text-base font-bold text-[#292D28]">
                  You're all caught up!
                </h4>

                <p className="mt-2 max-w-xs text-sm leading-6 text-[var(--color-muted)]">
                  No pending tasks due today.
                </p>

                <a
                  href="/app/tasks"
                  className="mt-4 text-sm font-bold text-[#496B54] hover:underline"
                >
                  View all tasks →
                </a>

              </div>
            )}
          </div>
        </div>

        {/* Quick Overview */}
        <div className="rounded-[26px] border border-[var(--color-border)] bg-white p-5 sm:p-7">

          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
            Your workspace
          </p>

          <h3 className="mt-1 font-heading text-xl font-bold">
            Quick overview
          </h3>

          <div className="mt-6 space-y-4">

            <div className="rounded-2xl bg-[#E3F1E9] p-4">
              <p className="text-xs font-semibold text-[#527665]">
                Workspace type
              </p>

              <p className="mt-2 text-lg font-bold text-[#20372C]">
                {activeWorkspace?.type || "Not selected"}
              </p>
            </div>

            <div className="rounded-2xl bg-[#F5E7C8] p-4">
              <p className="text-xs font-semibold text-[#806B3F]">
                Default currency
              </p>

              <p className="mt-2 text-lg font-bold text-[#493C20]">
                {activeWorkspace?.currency || "—"}
              </p>
            </div>

            <div className="rounded-2xl bg-[#DDD8F4] p-4">
              <p className="text-xs font-semibold text-[#655A91]">
                Your role
              </p>

              <p className="mt-2 text-lg font-bold text-[#393052]">
                {activeWorkspace?.role || "—"}
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* CREATE WORKSPACE MODAL */}
      {showCreateModal && (
        <WorkspaceModal
          title="Create workspace"
          description="Create a new space for your work."
          onClose={() => {
            if (!isSubmitting) {
              setShowCreateModal(false);
              setError("");
            }
          }}
        >
          <form onSubmit={handleCreateWorkspace} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm font-medium">
                Workspace name
              </label>

              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Freelance Projects"
                maxLength={60}
                required
                className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-black"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Workspace type
              </label>

              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-black"
              >
                <option value="PERSONAL">Personal</option>
                <option value="FREELANCER">Freelancer</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Currency
              </label>

              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-black"
              >
                <option value="INR">INR - Indian Rupee</option>
                <option value="USD">USD - US Dollar</option>
                <option value="EUR">EUR - Euro</option>
                <option value="GBP">GBP - British Pound</option>
              </select>
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}

            <ModalActions
              onCancel={() => {
                if (!isSubmitting) {
                  setShowCreateModal(false);
                  setError("");
                }
              }}
              isLoading={isSubmitting}
              submitLabel="Create workspace"
              loadingLabel="Creating..."
            />

          </form>
        </WorkspaceModal>
      )}

      {/* EDIT WORKSPACE MODAL */}
      {showEditModal && (
        <WorkspaceModal
          title="Edit workspace"
          description="Update your workspace settings."
          onClose={() => !isUpdating && setShowEditModal(false)}
        >
          <form onSubmit={handleUpdateWorkspace} className="space-y-5">

            <div>
              <label className="mb-2 block text-sm font-medium">
                Workspace name
              </label>

              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                maxLength={60}
                required
                className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none focus:border-black"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Workspace type
              </label>

              <select
                value={editType}
                onChange={(e) => setEditType(e.target.value)}
                className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-black"
              >
                <option value="PERSONAL">Personal</option>
                <option value="FREELANCER">Freelancer</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Currency
              </label>

              <select
                value={editCurrency}
                onChange={(e) => setEditCurrency(e.target.value)}
                className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-black"
              >
                <option value="INR">INR - Indian Rupee</option>
                <option value="USD">USD - US Dollar</option>
                <option value="EUR">EUR - Euro</option>
                <option value="GBP">GBP - British Pound</option>
              </select>
            </div>

            {editError && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {editError}
              </p>
            )}

            <ModalActions
              onCancel={() => setShowEditModal(false)}
              isLoading={isUpdating}
              submitLabel="Save changes"
              loadingLabel="Saving..."
            />

          </form>
        </WorkspaceModal>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-[65] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">

            <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 6h18" />
                <path d="M8 6V4h8v2" />
                <path d="m19 6-1 14H6L5 6" />
                <path d="M10 11v5M14 11v5" />
              </svg>
            </div>

            <p className="text-xs font-semibold uppercase tracking-wider text-red-500">
              Delete workspace
            </p>

            <h2 className="mt-2 text-xl font-semibold text-gray-900">
              Are you absolutely sure?
            </h2>

            <p className="mt-3 text-sm leading-6 text-gray-500">
              You're about to delete{" "}
              <span className="font-semibold text-gray-900">
                {activeWorkspace?.name}
              </span>
              . This action cannot be undone.
            </p>

            <div className="mt-4 rounded-xl border border-red-100 bg-red-50 p-4">
              <p className="text-sm font-medium text-red-700">
                Important
              </p>

              <p className="mt-1 text-xs leading-5 text-red-600">
                Associated workspace data may also be permanently deleted,
                depending on your database relations.
              </p>
            </div>

            {deleteError && (
              <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {deleteError}
              </p>
            )}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 rounded-xl border border-black/10 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                No, keep it
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteWorkspace}
                className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Yes, delete"}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* WORTHDAY PRO UPGRADE MODAL */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[3px]">
          <div className="relative w-full max-w-[420px] rounded-2xl border border-black/5 bg-white p-7 shadow-2xl">

            <button
              type="button"
              onClick={() => setShowUpgradeModal(false)}
              className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-black"
            >
              ✕
            </button>

            <div className="mb-7">
              <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff4b8]">
                <span className="text-xl">✦</span>
              </div>

              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gray-400">
                Worthday / Pro
              </p>

              <h2 className="mt-2 text-[25px] font-semibold tracking-tight text-[#171717]">
                Make room for more.
              </h2>

              <p className="mt-2 max-w-[330px] text-sm leading-6 text-gray-500">
                You've reached your workspace limit. Upgrade to keep your work
                organised across multiple spaces.
              </p>
            </div>

            <div className="border-y border-gray-100 py-5">
              <div className="flex items-baseline gap-1">
                <span className="text-[38px] font-semibold tracking-tight text-[#171717]">
                  ₹99
                </span>

                <span className="text-sm text-gray-500">/ month</span>
              </div>

              <p className="mt-1 text-xs text-gray-400">
                Simple pricing. More room to work.
              </p>

              <div className="mt-5 space-y-3">
                {[
                  "Create multiple workspaces",
                  "Switch between your workspaces",
                  "Access supported integrations",
                ].map((feature) => (
                  <div key={feature} className="flex items-center gap-3">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#fff6c9] text-[11px] font-bold text-[#8a7410]">
                      ✓
                    </span>

                    <span className="text-sm text-gray-700">
                      {feature}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <button
                type="button"
                disabled
                title="Payment integration is not configured yet"
                className="w-full cursor-not-allowed rounded-xl bg-[#f5df55] px-5 py-3.5 text-sm font-semibold text-[#171717] opacity-70"
              >
                Upgrade to Pro
              </button>

              <button
                type="button"
                onClick={() => setShowUpgradeModal(false)}
                className="w-full rounded-xl px-5 py-2.5 text-sm font-medium text-gray-500 hover:bg-gray-50 hover:text-black"
              >
                Continue with Free
              </button>
            </div>

            <p className="mt-4 text-center text-[11px] text-gray-400">
              Payment checkout coming soon
            </p>

          </div>
        </div>
      )}

    </div>
  );
};

/* Summary Card */
const SummaryCard = ({ title, value, description, background, icon }) => {
  return (
    <div
      className={`group relative min-h-[165px] overflow-hidden rounded-[24px] ${background} p-5 transition duration-200 hover:-translate-y-1 hover:shadow-md sm:p-6`}
    >
      <div className="relative z-10 flex items-center justify-between">
        <p className="text-sm font-bold text-[#343831]">{title}</p>

        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/70 text-lg font-bold text-[#343831]">
          {icon}
        </span>
      </div>

      <p className="relative z-10 mt-6 font-heading text-3xl font-extrabold tracking-tight text-[#20231F]">
        {value}
      </p>

      <p className="relative z-10 mt-1 text-xs font-medium text-[#555A52]">
        {description}
      </p>

      <div className="pointer-events-none absolute -bottom-12 -right-8 h-28 w-28 rounded-full bg-white/20 transition group-hover:scale-125" />
    </div>
  );
};

/* Workspace Modal */
const WorkspaceModal = ({ title, description, onClose, children }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">

        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="font-heading text-xl font-bold">
              {title}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {description}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-black"
          >
            ✕
          </button>
        </div>

        {children}

      </div>
    </div>
  );
};

/* Modal Actions */
const ModalActions = ({
  onCancel,
  isLoading,
  submitLabel,
  loadingLabel,
}) => {
  return (
    <div className="flex gap-3 pt-2">
      <button
        type="button"
        onClick={onCancel}
        disabled={isLoading}
        className="flex-1 rounded-xl border border-black/10 px-4 py-3 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50"
      >
        Cancel
      </button>

      <button
        type="submit"
        disabled={isLoading}
        className="flex-1 rounded-xl bg-[var(--color-accent)] px-4 py-3 text-sm font-semibold text-black hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isLoading ? loadingLabel : submitLabel}
      </button>
    </div>
  );
};

export default DashboardPage;
