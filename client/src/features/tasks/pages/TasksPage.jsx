
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import useTasks from "../../../hooks/useTasks.js";

import TaskCard from "../components/TaskCard.jsx";
import TaskFilters from "../components/TaskFilters.jsx";
import TaskSummary from "../components/TaskSummary.jsx";
import TaskCreateForm from "../components/TaskCreateForm.jsx";

const TasksPage = () => {
  const navigate = useNavigate();

  const {
    tasks,
    isLoading,
    error,
    deleteExistingTask,
    updateExistingTask,
  } = useTasks();

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("ACTIVE");
  const [priorityFilter, setPriorityFilter] = useState("ALL");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesStatus =
        activeFilter === "ALL" ||
        (activeFilter === "ACTIVE" &&
          ["TODO", "IN_PROGRESS"].includes(task.status)) ||
        (activeFilter === "COMPLETED" &&
          task.status === "COMPLETED");

      const matchesPriority =
        priorityFilter === "ALL" ||
        task.priority === priorityFilter;

      const matchesSearch = task.title
        ?.toLowerCase()
        .includes(search.trim().toLowerCase());

      return matchesStatus && matchesPriority && matchesSearch;
    });
  }, [tasks, activeFilter, priorityFilter, search]);

  const handleDelete = (task) => {
    setTaskToDelete(task);
  };

  const confirmDelete = async () => {
    if (!taskToDelete || isDeleting) return;

    try {
      setIsDeleting(true);
      await deleteExistingTask(taskToDelete.id);

      toast.success("Task deleted successfully");
      setTaskToDelete(null);
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to delete task"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleComplete = async (task) => {
    try {
      await updateExistingTask(task.id, {
        status: "COMPLETED",
      });

      toast.success("Task marked as completed");
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to update task"
      );
    }
  };

  const openTaskDetails = (task) => {
    navigate(`/app/tasks/${task.id}`);
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-3xl font-bold">
            Tasks
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Organise your work and keep track of your commitments.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="rounded-xl bg-[var(--color-accent)] px-5 py-3 text-sm font-semibold text-black transition hover:opacity-90"
        >
          + Create task
        </button>
      </section>

      {/* Summary */}
      <section>
        <TaskSummary tasks={tasks} />
      </section>

      {/* Filters and task list */}
      <section className="space-y-5">
        <TaskFilters
          search={search}
          setSearch={setSearch}
          status={activeFilter}
          setStatus={setActiveFilter}
          priority={priorityFilter}
          setPriority={setPriorityFilter}
        />

        {isLoading ? (
          <div className="max-w-4xl rounded-2xl border border-black/10 bg-white p-12 text-center text-sm text-gray-500">
            Loading tasks...
          </div>
        ) : error ? (
          <div className="max-w-4xl rounded-2xl border border-red-100 bg-red-50 p-8 text-center text-sm text-red-600">
            {error}
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="w-full rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
            <h3 className="font-semibold text-gray-800">
              {tasks.length === 0
                ? "No tasks yet"
                : "No matching tasks"}
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              {tasks.length === 0
                ? "Create your first task to get started."
                : "Try changing your search or filters."}
            </p>

            {tasks.length === 0 && (
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="mt-5 rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800"
              >
                Create your first task
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onClick={() => openTaskDetails(task)}
                onDelete={handleDelete}
                onComplete={handleComplete}
              />
            ))}
          </div>
        )}
      </section>

      {/* Create Task Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-3 sm:items-center sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setShowCreateModal(false);
            }
          }}
        >
          <div className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:max-h-[calc(100dvh-2rem)] sm:p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Create a task
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Add a new task to your workspace.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <TaskCreateForm
              onClose={() => setShowCreateModal(false)}
            />
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {taskToDelete && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !isDeleting) {
              setTaskToDelete(null);
            }
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#EAE8DF] bg-[#FFFDF8] p-6 shadow-2xl">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F9E5E5] text-[#B84C4C]">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" />
              </svg>
            </div>

            <h2 className="mt-4 text-lg font-bold text-[#252821]">
              Delete this task?
            </h2>

            <p className="mt-2 break-words text-sm leading-6 text-[#77786F]">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-[#252821]">
                "{taskToDelete.title}"
              </span>
              ? This action cannot be undone.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setTaskToDelete(null)}
                className="flex-1 rounded-xl border border-[#E5E2D8] bg-white px-4 py-2.5 text-sm font-semibold text-[#55564F] transition hover:bg-[#F5F3EB] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={confirmDelete}
                className="flex-1 rounded-xl bg-[#B94C4C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#A43D3D] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isDeleting ? "Deleting..." : "Delete task"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TasksPage;
