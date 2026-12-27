
import api from "./api.js";

export const createTask = async (workspaceId, taskData) => {
  const response = await api.post(
    `/tasks/workspaces/${workspaceId}/tasks`,
    taskData
  );

  return response.data;
};

export const getWorkspaceTasks = async (workspaceId) => {
  const response = await api.get(
    `/tasks/workspaces/${workspaceId}/tasks`
  );

  return response.data;
};

export const getTaskDetails = async (taskId) => {
  const response = await api.get(`/tasks/${taskId}`);

  return response.data;
};

export const updateTask = async (taskId, taskData) => {
  const response = await api.patch(
    `/tasks/${taskId}`,
    taskData
  );

  return response.data;
};

export const deleteTask = async (taskId) => {
  const response = await api.delete(`/tasks/${taskId}`);

  return response.data;
};

export const getTaskHistory = async (taskId) => {
  const response = await api.get(`/tasks/${taskId}/history`);

  return response.data;
};

// Create or update a task reminder
export const createTaskReminder = async (taskId, remindAt) => {
  const response = await api.post(`/tasks/${taskId}/reminder`, {
    remindAt,
  });

  return response.data;
};

// Get a task reminder
export const getTaskReminder = async (taskId) => {
  const response = await api.get(`/tasks/${taskId}/reminder`);

  return response.data;
};

// Cancel a task reminder
export const cancelTaskReminder = async (taskId) => {
  const response = await api.delete(`/tasks/${taskId}/reminder`);

  return response.data;
};