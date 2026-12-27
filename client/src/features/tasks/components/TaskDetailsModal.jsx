
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  getTaskDetails,
  getTaskHistory,
} from "../../../services/task.service.js";

const statusStyles = {
  TODO: "bg-gray-100 text-gray-700",
  IN_PROGRESS: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-green-100 text-green-700",
};

const priorityStyles = {
  LOW: "bg-gray-100 text-gray-600",
  MEDIUM: "bg-blue-50 text-blue-600",
  HIGH: "bg-orange-100 text-orange-700",
  URGENT: "bg-red-100 text-red-700",
};

const formatDate = (date) => {
  if (!date) return "Not set";

  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatField = (field) => {
  if (!field) return "";

  return field
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (char) => char.toUpperCase());
};

const TaskDetailsModal = ({ task, onClose, onEdit }) => {
  const [details, setDetails] = useState(task);
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadTaskDetails = async () => {
      try {
        setIsLoading(true);

        const [detailsResponse, historyResponse] = await Promise.all([
          getTaskDetails(task.id),
          getTaskHistory(task.id),
        ]);

        if (!active) return;

        setDetails(detailsResponse.data ?? detailsResponse);
        setHistory(historyResponse.data ?? []);
      } catch (error) {
        if (!active) return;

        toast.error(
          error.response?.data?.message ||
            "Failed to load task details"
        );
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadTaskDetails();

    return () => {
      active = false;
    };
  }, [task.id]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">

        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white p-6">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Task Details
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              View task information and activity.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-sm text-gray-500">
            Loading task details...
          </div>
        ) : (
          <div className="space-y-7 p-6">

            {/* Task information */}
            <section>
              <h3 className="text-lg font-semibold text-gray-900">
                {details.title}
              </h3>

              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-500">
                {details.description || "No description provided."}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    statusStyles[details.status] || statusStyles.TODO
                  }`}
                >
                  {details.status?.replace("_", " ")}
                </span>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    priorityStyles[details.priority] ||
                    priorityStyles.MEDIUM
                  }`}
                >
                  {details.priority} Priority
                </span>
              </div>
            </section>

            {/* Dates */}
            <section className="grid gap-4 rounded-xl bg-gray-50 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-gray-500">Due date</p>
                <p className="mt-1 text-sm font-medium text-gray-900">
                  {formatDate(details.dueDate)}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Created on</p>
                <p className="mt-1 text-sm font-medium text-gray-900">
                  {formatDate(details.createdAt)}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Last updated</p>
                <p className="mt-1 text-sm font-medium text-gray-900">
                  {formatDate(details.updatedAt)}
                </p>
              </div>

              {details.creator && (
                <div>
                  <p className="text-xs text-gray-500">Created by</p>
                  <p className="mt-1 text-sm font-medium text-gray-900">
                    {details.creator.name}
                  </p>
                </div>
              )}
            </section>

            {/* Activity history */}
            <section>
              <h3 className="mb-4 font-semibold text-gray-900">
                Activity History
              </h3>

              {history.length === 0 ? (
                <p className="rounded-xl bg-gray-50 p-5 text-center text-sm text-gray-500">
                  No activity history available.
                </p>
              ) : (
                <div className="space-y-4">
                  {history.map((activity) => (
                    <div
                      key={activity.id}
                      className="flex gap-3"
                    >
                      <div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-gray-400" />

                      <div className="min-w-0 flex-1 border-b border-gray-100 pb-4">
                        <p className="text-sm font-medium text-gray-800">
                          {activity.action === "CREATED"
                            ? "Task created"
                            : `Updated ${formatField(activity.field)}`}
                        </p>

                        {activity.action === "UPDATED" && (
                          <p className="mt-1 break-words text-xs text-gray-500">
                            {activity.oldValue || "Empty"} →{" "}
                            {activity.newValue || "Empty"}
                          </p>
                        )}

                        <div className="mt-2 flex flex-wrap gap-x-3 text-xs text-gray-400">
                          <span>
                            {activity.user?.name || "User"}
                          </span>
                          <span>
                            {formatDate(activity.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* Footer */}
        <div className="flex justify-end gap-3 border-t border-gray-100 p-5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Close
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => onEdit?.(details)}
            className="rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            Edit Task
          </button>
        </div>
      </div>
    </div>
  );
};

export default TaskDetailsModal;
