
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  createTask as createTaskApi,
  getWorkspaceTasks,
  updateTask as updateTaskApi,
  deleteTask as deleteTaskApi,
} from "../services/task.service.js";

export const TaskContext = createContext(null);

export const TaskProvider = ({ children, workspaceId }) => {
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const requestIdRef = useRef(0);

  // Load workspace tasks
  const loadTasks = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (!workspaceId) {
      setTasks([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    setTasks([]);
    setIsLoading(true);
    setError(null);

    try {
      const response = await getWorkspaceTasks(workspaceId);

      if (requestId !== requestIdRef.current) return;

      setTasks(response.data ?? []);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      setTasks([]);
      setError(
        err.response?.data?.message || "Failed to load tasks"
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [workspaceId]);

  useEffect(() => {
    loadTasks();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadTasks]);

  // Create task
  const createNewTask = useCallback(
    async (taskData) => {
      if (!workspaceId) {
        throw new Error("No active workspace");
      }

      const response = await createTaskApi(workspaceId, taskData);
      const newTask = response.data;

      setTasks((prev) => [newTask, ...prev]);

      return newTask;
    },
    [workspaceId]
  );

  // Update task
  const updateExistingTask = useCallback(
    async (taskId, taskData) => {
      const response = await updateTaskApi(taskId, taskData);
      const updatedTask = response.data;

      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId ? updatedTask : task
        )
      );

      return updatedTask;
    },
    []
  );

  // Delete task
  const deleteExistingTask = useCallback(async (taskId) => {
    await deleteTaskApi(taskId);

    setTasks((prev) =>
      prev.filter((task) => task.id !== taskId)
    );
  }, []);

  const value = useMemo(
    () => ({
      tasks,
      isLoading,
      error,
      loadTasks,
      createNewTask,
      updateExistingTask,
      deleteExistingTask,
    }),
    [
      tasks,
      isLoading,
      error,
      loadTasks,
      createNewTask,
      updateExistingTask,
      deleteExistingTask,
    ]
  );

  return (
    <TaskContext.Provider value={value}>
      {children}
    </TaskContext.Provider>
  );
};
