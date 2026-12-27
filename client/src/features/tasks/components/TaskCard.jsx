
import { useState } from "react";

const badgeStyles = {
  TODO: "bg-[#F8E9A8] text-[#66551C]",
  IN_PROGRESS: "bg-[#DCE5FA] text-[#40568B]",
  COMPLETED: "bg-[#D9F0DF] text-[#356847]",
  LOW: "bg-[#D9F0DF] text-[#356847]",
  MEDIUM: "bg-[#DCE5FA] text-[#40568B]",
  HIGH: "bg-[#F7DFC7] text-[#87501D]",
  URGENT: "bg-[#F5D9DF] text-[#963F55]",
};

const formatDate = (date) => {
  if (!date) return null;

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return null;

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const TaskCard = ({ task, onClick, onDelete, onComplete }) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const isCompleted = task.status === "COMPLETED";
  const status = task.status || "TODO";
  const priority = task.priority || "MEDIUM";
  const dueDate = formatDate(task.dueDate);

  const handleAction = (callback) => {
    setMenuOpen(false);
    callback?.(task);
  };

  return (
    <article className="group relative flex items-center gap-3 rounded-xl border border-[#EAE8DF] bg-white px-3 py-3 transition hover:border-[#D9D5C8] hover:bg-[#FFFDF7] hover:shadow-[0_3px_12px_rgba(35,35,25,0.045)] sm:gap-4 sm:px-4">

      {/* Task icon */}
      <button
        type="button"
        onClick={onClick}
        aria-label={`View ${task.title}`}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F8F3D9] text-[#82732D] transition group-hover:bg-[#F4EABF] sm:h-11 sm:w-11"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="m8 12 2.5 2.5L16 9" />
        </svg>
      </button>

      {/* Main task information */}
      <button
        type="button"
        onClick={onClick}
        className="min-w-0 flex-1 text-left"
      >
        <h3
          className={`truncate text-[13px] font-semibold tracking-tight text-[#252821] sm:text-sm ${
            isCompleted ? "line-through opacity-60" : ""
          }`}
        >
          {task.title}
        </h3>

        <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-1.5">
          <span
            className={`rounded-full px-2 py-0.5 text-[9px] font-semibold sm:text-[10px] ${
              badgeStyles[status] || badgeStyles.TODO
            }`}
          >
            {status.replace("_", " ")}
          </span>

          <span
            className={`rounded-full px-2 py-0.5 text-[9px] font-semibold sm:text-[10px] ${
              badgeStyles[priority] || badgeStyles.MEDIUM
            }`}
          >
            {priority}
          </span>

          {dueDate && (
            <span className="ml-0.5 flex items-center gap-1 text-[10px] text-[#85857B]">
              <svg
                viewBox="0 0 24 24"
                className="h-3 w-3"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="5" width="18" height="16" rx="2" />
                <path d="M16 3v4M8 3v4M3 10h18" />
              </svg>
              {dueDate}
            </span>
          )}
        </div>

        {task.description && (
          <p className="mt-1 hidden truncate text-[11px] text-[#929188] sm:block">
            {task.description}
          </p>
        )}
      </button>

      {/* Three-dot menu */}
      <div className="relative shrink-0">
        <button
          type="button"
          onClick={() => setMenuOpen((previous) => !previous)}
          aria-label="Task options"
          aria-expanded={menuOpen}
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#85857B] transition hover:bg-[#F0EEE5] hover:text-[#252821]"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="currentColor"
          >
            <circle cx="5" cy="12" r="1.7" />
            <circle cx="12" cy="12" r="1.7" />
            <circle cx="19" cy="12" r="1.7" />
          </svg>
        </button>

        {menuOpen && (
          <>
            <button
              type="button"
              aria-label="Close task menu"
              className="fixed inset-0 z-20 cursor-default"
              onClick={() => setMenuOpen(false)}
            />

            <div className="absolute right-0 top-9 z-30 w-40 overflow-hidden rounded-xl border border-[#EAE8DF] bg-white p-1.5 shadow-lg">
              <button
                type="button"
                onClick={() => handleAction(onClick)}
                className="w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-gray-700 transition hover:bg-[#F5F3EB]"
              >
                View details
              </button>

              {!isCompleted && (
                <button
                  type="button"
                  onClick={() => handleAction(onComplete)}
                  className="w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-gray-700 transition hover:bg-[#EDF5EF]"
                >
                  Mark complete
                </button>
              )}

              <button
                type="button"
                onClick={() => handleAction(onDelete)}
                className="w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-red-600 transition hover:bg-red-50"
              >
                Delete task
              </button>
            </div>
          </>
        )}
      </div>
    </article>
  );
};

export default TaskCard;
