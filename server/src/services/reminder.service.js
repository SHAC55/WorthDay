
import ApiError from "../utils/ApiError.js";

import {
  createReminder,
  findReminderByTaskId,
  updateReminder,
} from "../repositories/reminder.repository.js";

import { findTaskById } from "../repositories/task.repository.js";
import { findWorkspaceMembership } from "../repositories/workspace.repository.js";

const ensureReminderAccess = async (userId, taskId) => {
  const task = await findTaskById(taskId);

  if (!task || task.isTemplate) {
    throw new ApiError(404, "Task not found");
  }

  const membership = await findWorkspaceMembership(
    userId,
    task.workspaceId
  );

  if (!membership) {
    throw new ApiError(403, "You do not have access to this task");
  }

  const isOwner = membership.role === "OWNER";
  const isCreator = task.creatorId === userId;

  if (!isOwner && !isCreator) {
    throw new ApiError(403, "You cannot modify this task's reminder");
  }

  return task;
};

export const setTaskReminder = async (userId, taskId, remindAt) => {
  const task = await ensureReminderAccess(userId, taskId);

  if (task.status === "COMPLETED") {
    throw new ApiError(400, "Cannot set a reminder for a completed task");
  }

  const reminderDate = new Date(remindAt);

  if (Number.isNaN(reminderDate.getTime())) {
    throw new ApiError(400, "Invalid reminder date");
  }

  if (reminderDate <= new Date()) {
    throw new ApiError(400, "Reminder time must be in the future");
  }

  const existingReminder = await findReminderByTaskId(taskId);

  const data = {
    remindAt: reminderDate,
    status: "PENDING",
    sentAt: null,
    failureReason: null,
  };

  if (existingReminder) {
    return updateReminder(taskId, data);
  }

  return createReminder({
    taskId,
    ...data,
  });
};

export const cancelTaskReminder = async (userId, taskId) => {
  await ensureReminderAccess(userId, taskId);

  const reminder = await findReminderByTaskId(taskId);

  if (!reminder) {
    throw new ApiError(404, "Reminder not found");
  }

  if (reminder.status === "SENT") {
    throw new ApiError(400, "A sent reminder cannot be cancelled");
  }

  if (reminder.status === "CANCELLED") {
    throw new ApiError(400, "Reminder is already cancelled");
  }

  return updateReminder(taskId, {
    status: "CANCELLED",
  });
};

export const getTaskReminder = async (userId, taskId) => {
  await ensureReminderAccess(userId, taskId);

  return findReminderByTaskId(taskId);
};
