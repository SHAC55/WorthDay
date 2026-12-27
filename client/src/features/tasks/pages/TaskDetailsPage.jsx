
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import {
  getTaskDetails,
  getTaskHistory,
  deleteTask,
  getTaskReminder,
  createTaskReminder,
  cancelTaskReminder,
} from "../../../services/task.service.js";

const statusStyles = {
  TODO: "bg-[#F8F0CB] text-[#826D25]",
  IN_PROGRESS: "bg-[#E8EDFA] text-[#526A9D]",
  COMPLETED: "bg-[#E5F2E8] text-[#477653]",
};

const priorityStyles = {
  LOW: "bg-[#E5F2E8] text-[#477653]",
  MEDIUM: "bg-[#E8EDFA] text-[#526A9D]",
  HIGH: "bg-[#F9EBDC] text-[#A36B32]",
  URGENT: "bg-[#F8E6E8] text-[#A64D5B]",
};

const reminderStyles = {
  PENDING: "bg-[#E8EDFA] text-[#526A9D]",
  SENT: "bg-[#E5F2E8] text-[#477653]",
  FAILED: "bg-[#F8E6E8] text-[#A64D5B]",
  CANCELLED: "bg-[#F0EFEA] text-[#77786F]",
};

const reminderLabels = {
  PENDING: "Scheduled",
  SENT: "Email sent",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};

const formatDate = (date) => {
  if (!date) return "Not set";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not set";

  return parsed.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatField = (field) =>
  field
    ? field.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())
    : "";

const toLocalDateTime = (date) => {
  if (!date) return "";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "";

  const offset = parsed.getTimezoneOffset() * 60000;

  return new Date(parsed.getTime() - offset).toISOString().slice(0, 16);
};

const getReminderData = (response) => response?.data ?? null;

const Icon = ({ name, className = "h-5 w-5" }) => {
  const paths = {
    back: <path d="m15 18-6-6 6-6M9 12h12" />,
    edit: (
      <>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6" />
        <path d="M10 11v5m4-5v5" />
      </>
    ),
    description: (
      <>
        <path d="M8 6h13M8 12h13M8 18h13" />
        <path d="M3 6h.01M3 12h.01M3 18h.01" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
      </>
    ),
    chevron: <path d="m6 9 6 6 6-6" />,
    check: <path d="m5 12 4 4L19 6" />,
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M5 21a7 7 0 0 1 14 0" />
      </>
    ),
  };

  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
};

const SectionHeading = ({ icon, title, description }) => (
  <div className="mb-5 flex items-center gap-3">
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F5F1DE] text-[#82732D]">
      <Icon name={icon} />
    </div>

    <div>
      <h2 className="text-sm font-semibold text-[#292B25]">{title}</h2>
      {description && (
        <p className="mt-0.5 text-xs text-[#929188]">{description}</p>
      )}
    </div>
  </div>
);

const TaskDetailsPage = () => {
  const { taskId } = useParams();
  const navigate = useNavigate();

  const [task, setTask] = useState(null);
  const [history, setHistory] = useState([]);
  const [reminder, setReminder] = useState(null);
  const [reminderDateTime, setReminderDateTime] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSavingReminder, setIsSavingReminder] = useState(false);
  const [isCancellingReminder, setIsCancellingReminder] = useState(false);

  // Load task, history and reminder
  useEffect(() => {
    let active = true;

    const loadDetails = async () => {
      try {
        setIsLoading(true);

        const [taskResponse, historyResponse, reminderResponse] =
          await Promise.all([
            getTaskDetails(taskId),
            getTaskHistory(taskId),
            getTaskReminder(taskId),
          ]);

        if (!active) return;

        const taskData = taskResponse.data ?? taskResponse;
        const reminderData = getReminderData(reminderResponse);

        setTask(taskData);
        setHistory(historyResponse.data ?? []);
        setReminder(reminderData);
        setReminderDateTime(toLocalDateTime(reminderData?.remindAt));
      } catch (error) {
        if (!active) return;

        toast.error(error.response?.data?.message || "Failed to load task");
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadDetails();

    return () => {
      active = false;
    };
  }, [taskId]);

  // Refresh pending reminder status every 10 seconds
  useEffect(() => {
    if (reminder?.status !== "PENDING") return;

    let active = true;

    const refreshReminder = async () => {
      try {
        const response = await getTaskReminder(taskId);

        if (active) {
          setReminder(getReminderData(response));
        }
      } catch (error) {
        console.error("Failed to refresh reminder:", error);
      }
    };

    const interval = setInterval(refreshReminder, 10000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [taskId, reminder?.status]);

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this task?")) {
      return;
    }

    try {
      await deleteTask(taskId);
      toast.success("Task deleted successfully");
      navigate("/app/tasks");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete task");
    }
  };

  const handleSetReminder = async (e) => {
    e.preventDefault();

    if (!reminderDateTime) {
      toast.error("Please select a reminder date and time");
      return;
    }

    const remindAt = new Date(reminderDateTime);

    if (Number.isNaN(remindAt.getTime()) || remindAt <= new Date()) {
      toast.error("Please select a future date and time");
      return;
    }

    try {
      setIsSavingReminder(true);

      const response = await createTaskReminder(
        taskId,
        remindAt.toISOString()
      );

      setReminder(getReminderData(response));
      toast.success("Reminder scheduled successfully");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to schedule reminder"
      );
    } finally {
      setIsSavingReminder(false);
    }
  };

  const handleCancelReminder = async () => {
    if (isCancellingReminder) return;

    try {
      setIsCancellingReminder(true);

      const response = await getTaskReminder(taskId);
      const latestReminder = getReminderData(response);

      setReminder(latestReminder);

      if (!latestReminder) {
        toast.error("No reminder found");
        return;
      }

      if (latestReminder.status === "SENT") {
        toast("This reminder email has already been sent.");
        return;
      }

      if (latestReminder.status !== "PENDING") {
        toast.error("This reminder can no longer be cancelled");
        return;
      }

      await cancelTaskReminder(taskId);

      setReminder((previous) =>
        previous ? { ...previous, status: "CANCELLED" } : null
      );

      toast.success("Reminder cancelled successfully");
    } catch (error) {
      try {
        const response = await getTaskReminder(taskId);
        const latestReminder = getReminderData(response);

        setReminder(latestReminder);

        if (latestReminder?.status === "SENT") {
          toast("This reminder email has already been sent.");
          return;
        }
      } catch (refreshError) {
        console.error("Failed to refresh reminder:", refreshError);
      }

      toast.error(error.response?.data?.message || "Failed to cancel reminder");
    } finally {
      setIsCancellingReminder(false);
    }
  };

  if (isLoading) {
    return (
      <div className="w-full animate-pulse space-y-6 pb-8">
        <div className="h-4 w-32 rounded bg-[#EAE8DF]" />
        <div className="h-28 rounded-2xl bg-white" />
        <div className="grid gap-5 md:grid-cols-2">
          <div className="h-56 rounded-2xl bg-white" />
          <div className="h-56 rounded-2xl bg-white" />
        </div>
        <div className="h-48 rounded-2xl bg-white" />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="w-full rounded-2xl border border-[#EAE8DF] bg-white p-12 text-center">
        <h2 className="font-semibold text-[#292B25]">Task not found</h2>
        <p className="mt-2 text-sm text-[#929188]">
          This task may have been deleted or is no longer available.
        </p>
        <button
          onClick={() => navigate("/app/tasks")}
          className="mt-5 rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-[#292B25] transition hover:brightness-95"
        >
          Back to tasks
        </button>
      </div>
    );
  }

  const isCompleted = task.status === "COMPLETED";
  const canCancelReminder = reminder?.status === "PENDING";

  return (
    <div className="w-full space-y-6 pb-10">
      {/* Breadcrumb */}
      <button
        onClick={() => navigate("/app/tasks")}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#85857B] transition hover:text-[#292B25]"
      >
        <Icon name="back" className="h-4 w-4" />
        All tasks
      </button>

      {/* Task header */}
      <section className="overflow-hidden rounded-2xl border border-[#EAE8DF] bg-white shadow-[0_3px_16px_rgba(35,35,25,0.025)]">
        <div className="flex flex-col gap-5 p-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                  statusStyles[task.status] || statusStyles.TODO
                }`}
              >
                {task.status?.replace("_", " ")}
              </span>

              <span
                className={`rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                  priorityStyles[task.priority] || priorityStyles.MEDIUM
                }`}
              >
                {task.priority} PRIORITY
              </span>
            </div>

            <h1 className="break-words text-2xl font-bold tracking-tight text-[#292B25] sm:text-3xl lg:text-[34px]">
              {task.title}
            </h1>

            <p className="mt-3 text-xs text-[#929188]">
              Created {formatDate(task.createdAt)}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              onClick={() => navigate(`/app/tasks/${taskId}/edit`)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E8E5DC] bg-white px-4 py-2.5 text-sm font-semibold text-[#55564F] transition hover:bg-[#F8F7F2]"
            >
              <Icon name="edit" className="h-4 w-4" />
              Edit task
            </button>

            <button
              onClick={handleDelete}
              className="inline-flex items-center gap-2 rounded-xl border border-[#F0DEDE] bg-white px-4 py-2.5 text-sm font-semibold text-[#B45B5B] transition hover:bg-[#FFF5F5]"
            >
              <Icon name="trash" className="h-4 w-4" />
              Delete
            </button>
          </div>
        </div>

        {/* Task metadata */}
        <div className="grid grid-cols-1 border-t border-[#F0EEE7] bg-[#FAF9F5] sm:grid-cols-3">
          <div className="flex items-center gap-3 px-5 py-4 sm:px-7">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#82732D]">
              <Icon name="calendar" className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#929188]">Due date</p>
              <p className="mt-0.5 text-sm font-semibold text-[#45463F]">
                {formatDate(task.dueDate)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 border-t border-[#F0EEE7] px-5 py-4 sm:border-l sm:border-t-0 sm:px-7">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#82732D]">
              <Icon name="clock" className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#929188]">Last updated</p>
              <p className="mt-0.5 text-sm font-semibold text-[#45463F]">
                {formatDate(task.updatedAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 border-t border-[#F0EEE7] px-5 py-4 sm:border-l sm:border-t-0 sm:px-7">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#82732D]">
              <Icon name="user" className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#929188]">Created by</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-[#45463F]">
                {task.creator?.name || "You"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Description + Task Overview */}
      <section className="grid items-stretch gap-5 md:grid-cols-2">
        {/* Description */}
        <section className="rounded-2xl border border-[#EAE8DF] bg-white p-5 shadow-[0_3px_14px_rgba(35,35,25,0.02)] sm:p-6">
          <SectionHeading
            icon="description"
            title="Description"
            description="Details and notes about this task"
          />

          <div className="min-h-28 rounded-xl bg-[#FAF9F5] p-5">
            <p className="whitespace-pre-wrap text-sm leading-7 text-[#66675F]">
              {task.description || "No description has been added yet."}
            </p>
          </div>
        </section>

        {/* Task Overview */}
        <section className="rounded-2xl border border-[#EAE8DF] bg-white p-5 shadow-[0_3px_14px_rgba(35,35,25,0.02)] sm:p-6">
          <div className="mb-5">
            <h2 className="text-sm font-semibold text-[#292B25]">
              Task overview
            </h2>
            <p className="mt-1 text-xs text-[#929188]">
              Current task properties
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-5 gap-y-5">
            <div>
              <p className="mb-2 text-xs font-medium text-[#929188]">
                Status
              </p>
              <span
                className={`inline-flex rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  statusStyles[task.status] || statusStyles.TODO
                }`}
              >
                {task.status?.replace("_", " ")}
              </span>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-[#929188]">
                Priority
              </p>
              <span
                className={`inline-flex rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  priorityStyles[task.priority] || priorityStyles.MEDIUM
                }`}
              >
                {task.priority}
              </span>
            </div>

            <div className="border-t border-[#F0EEE7] pt-3">
              <p className="text-xs text-[#929188]">Due date</p>
              <p className="mt-1.5 text-sm font-semibold text-[#45463F]">
                {formatDate(task.dueDate)}
              </p>
            </div>

            <div className="border-t border-[#F0EEE7] pt-3">
              <p className="text-xs text-[#929188]">Created on</p>
              <p className="mt-1.5 text-sm font-semibold text-[#45463F]">
                {formatDate(task.createdAt)}
              </p>
            </div>
          </div>
        </section>
      </section>

      {/* Email Reminder - Full Width */}
      <section className="overflow-hidden rounded-2xl border border-[#EAE8DF] bg-white shadow-[0_3px_14px_rgba(35,35,25,0.02)]">
        <div className="flex items-center gap-3 border-b border-[#F0EEE7] px-5 py-4 sm:px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F1DE] text-[#82732D]">
            <Icon name="bell" />
          </div>

          <div>
            <h2 className="text-sm font-semibold text-[#292B25]">
              Email reminder
            </h2>
            <p className="mt-1 text-xs text-[#929188]">
              Stay on top of this task
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {isCompleted ? (
            <div className="rounded-xl bg-[#F8F7F2] p-4">
              <p className="text-sm leading-6 text-[#77786F]">
                Reminders are unavailable for completed tasks.
              </p>
            </div>
          ) : (
            <div className="grid items-start gap-6 lg:grid-cols-2">
              {/* Current reminder status */}
              <div>
                {reminder ? (
                  <div className="rounded-xl border border-[#ECEAE1] bg-[#FAF9F5] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-[#77786F]">
                          Reminder status
                        </p>

                        <span
                          className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            reminderStyles[reminder.status] ||
                            reminderStyles.PENDING
                          }`}
                        >
                          {reminderLabels[reminder.status] || reminder.status}
                        </span>
                      </div>

                      <div className="text-right">
                        <p className="text-xs text-[#929188]">
                          {reminder.status === "SENT"
                            ? "Email sent at"
                            : "Scheduled for"}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[#45463F]">
                          {formatDate(reminder.sentAt || reminder.remindAt)}
                        </p>
                      </div>
                    </div>

                    {reminder.status === "FAILED" &&
                      reminder.failureReason && (
                        <p className="mt-4 break-words rounded-lg bg-[#FCEDEE] p-3 text-xs leading-5 text-[#963F55]">
                          {reminder.failureReason}
                        </p>
                      )}

                    {reminder.status === "SENT" && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg bg-[#EDF6EF] px-3 py-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D9F0DF] text-[#356847]">
                          <Icon name="check" className="h-3.5 w-3.5" />
                        </span>
                        <p className="text-xs font-medium text-[#356847]">
                          Your reminder email has been sent.
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#FAF9F5] p-5">
                    <p className="text-sm font-semibold text-[#45463F]">
                      No reminder scheduled
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[#929188]">
                      Choose a date and time to receive an email reminder for
                      this task.
                    </p>
                  </div>
                )}
              </div>

              {/* Schedule / Cancel */}
              <div>
                {(!reminder || reminder.status !== "PENDING") && (
                  <form
                    onSubmit={handleSetReminder}
                    className="space-y-4"
                  >
                    <div>
                      <label
                        htmlFor="reminderDateTime"
                        className="mb-2 block text-xs font-semibold text-[#55564F]"
                      >
                        {reminder
                          ? "Schedule another reminder"
                          : "Remind me at"}
                      </label>

                      <input
                        id="reminderDateTime"
                        type="datetime-local"
                        value={reminderDateTime}
                        onChange={(e) => setReminderDateTime(e.target.value)}
                        min={toLocalDateTime(new Date())}
                        required
                        className="w-full rounded-xl border border-[#E5E2D8] bg-white px-3 py-3 text-sm text-[#34362F] outline-none transition focus:border-[#C9BE72] focus:ring-2 focus:ring-[#F4EABF]/50"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSavingReminder}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-4 py-3 text-sm font-semibold text-[#292B25] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSavingReminder
                        ? "Scheduling..."
                        : reminder
                          ? "Schedule another reminder"
                          : "Set reminder"}
                    </button>
                  </form>
                )}

                {canCancelReminder && (
                  <button
                    type="button"
                    onClick={handleCancelReminder}
                    disabled={isCancellingReminder}
                    className="mt-3 w-full rounded-xl border border-[#F0DEDE] bg-white px-4 py-3 text-sm font-semibold text-[#B45B5B] transition hover:bg-[#FFF5F5] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isCancellingReminder
                      ? "Checking reminder..."
                      : "Cancel reminder"}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Activity History - Collapsible Full Width */}
      <details className="group overflow-hidden rounded-2xl border border-[#EAE8DF] bg-white shadow-[0_3px_14px_rgba(35,35,25,0.02)]">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 transition hover:bg-[#FAF9F5] sm:px-6 sm:py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF0FA] text-[#536B9C]">
              <Icon name="clock" />
            </div>

            <div>
              <h2 className="text-sm font-semibold text-[#292B25]">
                Activity history
              </h2>
              <p className="mt-1 text-xs text-[#929188]">
                {history.length}{" "}
                {history.length === 1 ? "activity" : "activities"} recorded
              </p>
            </div>
          </div>

          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#EAE8DF] text-[#85857B] transition-transform duration-200 group-open:rotate-180">
            <Icon name="chevron" className="h-4 w-4" />
          </div>
        </summary>

        <div className="border-t border-[#F0EEE7] px-5 py-5 sm:px-6 sm:py-6">
          {history.length === 0 ? (
            <p className="text-sm text-[#85857B]">
              No activity history available.
            </p>
          ) : (
            <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
              {history.map((activity) => (
                <div key={activity.id} className="flex gap-3">
                  <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#EAE8DF] bg-[#FAF9F5]">
                    <span className="h-2 w-2 rounded-full bg-[#D6C75B]" />
                  </div>

                  <div className="min-w-0 flex-1 border-b border-[#F0EEE7] pb-4">
                    <p className="text-sm font-semibold text-[#34362F]">
                      {activity.action === "CREATED"
                        ? "Task created"
                        : `Updated ${formatField(activity.field)}`}
                    </p>

                    {activity.action === "UPDATED" && (
                      <p className="mt-2 break-words text-xs leading-6 text-[#85857B]">
                        <span className="rounded-md bg-[#F5F3ED] px-2 py-1">
                          {activity.oldValue || "Empty"}
                        </span>
                        <span className="mx-2">→</span>
                        <span className="rounded-md bg-[#F5F3ED] px-2 py-1">
                          {activity.newValue || "Empty"}
                        </span>
                      </p>
                    )}

                    <p className="mt-2 text-[11px] text-[#A09F96]">
                      {activity.user?.name || "User"} ·{" "}
                      {formatDate(activity.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </details>
    </div>
  );
};

export default TaskDetailsPage;
