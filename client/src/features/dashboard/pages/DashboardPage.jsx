
import { useState } from "react";
import toast from "react-hot-toast";
import useWorkspace from "../../../hooks/useWorkspace.js";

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

  // Create form
  const [name, setName] = useState("");
  const [type, setType] = useState("PERSONAL");
  const [currency, setCurrency] = useState("INR");

  // Edit form
  const [editName, setEditName] = useState("");
  const [editType, setEditType] = useState("PERSONAL");
  const [editCurrency, setEditCurrency] = useState("INR");

  // Loading states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Form errors
  const [error, setError] = useState("");
  const [editError, setEditError] = useState("");
  const [deleteError, setDeleteError] = useState("");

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
        setError("");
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

  // Open edit modal with existing details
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

  return (
    <div className="space-y-8">

      {/* Dashboard Header */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-gray-500">
            Monday, November 27
          </p>

          <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight">
            Good evening.
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Here's what's happening with your day.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError("");
            setShowCreateModal(true);
          }}
          className="rounded-xl bg-[var(--color-accent)] px-5 py-3 text-sm font-semibold text-black transition hover:opacity-90"
        >
          + Create Workspace
        </button>
      </section>

      {/* Active Workspace */}
      <section className="rounded-2xl border border-black/10 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Active workspace
            </p>

            {isLoading ? (
              <p className="mt-2 text-sm text-gray-500">
                Loading workspace...
              </p>
            ) : (
              <>
                <h3 className="mt-2 text-xl font-bold">
                  {activeWorkspace?.name || "No workspace selected"}
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  {activeWorkspace
                    ? `${activeWorkspace.type} · ${activeWorkspace.currency}`
                    : "Create or select a workspace"}
                </p>
              </>
            )}
          </div>

          {activeWorkspace?.role === "OWNER" && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={openEditModal}
                disabled={isLoading}
                className="rounded-xl border border-black/10 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Edit workspace
              </button>

              <button
                type="button"
                onClick={() => {
                  setDeleteError("");
                  setShowDeleteModal(true);
                }}
                disabled={isLoading}
                className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
              >
                Delete workspace
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Summary Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Tasks completed"
          value="0"
          description="No tasks completed yet"
        />

        <SummaryCard
          title="Active projects"
          value="0"
          description="Projects you're working on"
        />

        <SummaryCard
          title="Monthly income"
          value="₹0"
          description="Income recorded this month"
        />

        <SummaryCard
          title="Monthly expenses"
          value="₹0"
          description="Expenses recorded this month"
        />
      </section>

      {/* Dashboard Content */}
      <section className="grid gap-5 xl:grid-cols-3">

        <div className="rounded-2xl border border-black/10 bg-white p-6 xl:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <h3 className="font-heading text-lg font-bold">
              Today's tasks
            </h3>

            <button
              type="button"
              className="text-sm font-semibold text-gray-500 transition hover:text-black"
            >
              View all
            </button>
          </div>

          <div className="flex min-h-40 items-center justify-center rounded-xl border border-dashed border-gray-200">
            <p className="text-sm text-gray-400">
              Your tasks will appear here.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-black/10 bg-white p-6">
          <h3 className="mb-6 font-heading text-lg font-bold">
            Quick overview
          </h3>

          <div className="flex min-h-40 items-center justify-center rounded-xl border border-dashed border-gray-200">
            <p className="text-sm text-gray-400">
              Your activity will appear here.
            </p>
          </div>
        </div>

      </section>

      {/* CREATE WORKSPACE MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">

            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="font-heading text-xl font-bold">
                  Create workspace
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Create a new space for your work.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!isSubmitting) {
                    setShowCreateModal(false);
                    setError("");
                  }
                }}
                disabled={isSubmitting}
                className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-black disabled:opacity-50"
              >
                ✕
              </button>
            </div>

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
                  className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm outline-none transition focus:border-black"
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

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isSubmitting) {
                      setShowCreateModal(false);
                      setError("");
                    }
                  }}
                  disabled={isSubmitting}
                  className="flex-1 rounded-xl border border-black/10 px-4 py-3 text-sm font-semibold transition hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting || !name.trim()}
                  className="flex-1 rounded-xl bg-[var(--color-accent)] px-4 py-3 text-sm font-semibold text-black transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting ? "Creating..." : "Create workspace"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* EDIT WORKSPACE MODAL */}
      {showEditModal && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">

            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="font-heading text-xl font-bold">
                  Edit workspace
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Update your workspace settings.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                disabled={isUpdating}
                className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-black disabled:opacity-50"
              >
                ✕
              </button>
            </div>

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

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  disabled={isUpdating}
                  className="flex-1 rounded-xl border border-black/10 px-4 py-3 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isUpdating || !editName.trim()}
                  className="flex-1 rounded-xl bg-[var(--color-accent)] px-4 py-3 text-sm font-semibold text-black hover:opacity-90 disabled:opacity-50"
                >
                  {isUpdating ? "Saving..." : "Save changes"}
                </button>
              </div>

            </form>
          </div>
        </div>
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
                className="flex-1 rounded-xl border border-black/10 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                No, keep it
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteWorkspace}
                className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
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
              className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-black"
            >
              ✕
            </button>

            <div className="mb-7">
              <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff4b8]">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 3v18M3 12h18" />
                </svg>
              </div>

              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gray-400">
                Worthday / Pro
              </p>

              <h2 className="mt-2 text-[25px] font-semibold tracking-tight text-[#171717]">
                Make room for more.
              </h2>

              <p className="mt-2 max-w-[330px] text-sm leading-6 text-gray-500">
                You've reached your workspace limit. Upgrade to keep your work organised across multiple spaces.
              </p>
            </div>

            <div className="border-y border-gray-100 py-5">
              <div className="flex items-baseline gap-1">
                <span className="text-[38px] font-semibold tracking-tight text-[#171717]">
                  ₹99
                </span>

                <span className="text-sm text-gray-500">
                  / month
                </span>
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
                className="w-full rounded-xl px-5 py-2.5 text-sm font-medium text-gray-500 transition hover:bg-gray-50 hover:text-black"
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
const SummaryCard = ({ title, value, description }) => {
  return (
    <div className="rounded-2xl border border-black/10 bg-white p-5">
      <p className="text-sm font-medium text-gray-500">
        {title}
      </p>

      <p className="mt-4 font-heading text-3xl font-bold tracking-tight">
        {value}
      </p>

      <p className="mt-2 text-xs text-gray-400">
        {description}
      </p>
    </div>
  );
};

export default DashboardPage;
