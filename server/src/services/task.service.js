import prisma from "../config/database.js";
import ApiError from "../utils/ApiError.js";

import {
  createTask,
  createTaskRecurrence,
  findTasksByWorkspace,
  findTaskById,
  updateTaskById,
  deleteTaskById,
  createTaskActivity,
  findTaskActivities,
  createTaskLink,
  findTaskLinks,
  deleteTaskLink,
  findTaskLinkById,
} from "../repositories/task.repository.js";

import { findWorkspaceMembership } from "../repositories/workspace.repository.js";
import { cancelPendingReminder } from "../repositories/reminder.repository.js";

const ensureWorkspaceAccess = async (userId, workspaceId) => {
  const membership = await findWorkspaceMembership(userId, workspaceId);

  if (!membership) {
    throw new ApiError(403, "You do not have access to this workspace");
  }

  return membership;
};

const ensureTaskAccess = async (userId, taskId) => {
  const task = await findTaskById(taskId);

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  const membership = await ensureWorkspaceAccess(userId, task.workspaceId);

  return { task, membership };
};

const ensureCanModify = (userId, task, membership) => {
  const isOwner = membership.role === "OWNER";
  const isCreator = task.creatorId === userId;

  if (!isOwner && !isCreator) {
    throw new ApiError(403, "You cannot modify this task");
  }
};

const formatValue = (value) => {
  if (value === null || value === undefined) return null;

  if (value instanceof Date) return value.toISOString();

  return String(value);
};

const validateRecurrence = (recurrence) => {
  if (!recurrence || typeof recurrence !== "object") {
    throw new ApiError(400, "Recurrence details are required");
  }

  const {
    frequency,
    interval = 1,
    startsAt,
    endsAt = null,
    daysOfWeek = [],
    dayOfMonth = null,
    timezone = "Asia/Kolkata",
  } = recurrence;

  if (!["DAILY", "WEEKLY", "MONTHLY"].includes(frequency)) {
    throw new ApiError(400, "Invalid recurrence frequency");
  }

  if (!Number.isInteger(interval) || interval < 1) {
    throw new ApiError(400, "Interval must be a positive integer");
  }

  const startDate = new Date(startsAt);

  if (!startsAt || Number.isNaN(startDate.getTime())) {
    throw new ApiError(400, "A valid recurrence start date is required");
  }

  const endDate = endsAt ? new Date(endsAt) : null;

  if (endsAt && Number.isNaN(endDate.getTime())) {
    throw new ApiError(400, "Invalid recurrence end date");
  }

  if (endDate && endDate < startDate) {
    throw new ApiError(400, "End date cannot be before start date");
  }

  if (!Array.isArray(daysOfWeek)) {
    throw new ApiError(400, "Days of week must be an array");
  }

  if (
    frequency === "WEEKLY" &&
    (daysOfWeek.length === 0 ||
      daysOfWeek.some((day) => !Number.isInteger(day) || day < 0 || day > 6))
  ) {
    throw new ApiError(400, "Select valid weekdays from 0 to 6");
  }

  if (
    frequency === "MONTHLY" &&
    dayOfMonth !== null &&
    (!Number.isInteger(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 31)
  ) {
    throw new ApiError(400, "Day of month must be between 1 and 31");
  }

  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
  } catch {
    throw new ApiError(400, "Invalid timezone");
  }

  return {
    frequency,
    interval,
    startsAt: startDate,
    endsAt: endDate,
    daysOfWeek: [...new Set(daysOfWeek)],
    dayOfMonth,
    timezone,
  };
};

export const createWorkspaceTask = async (userId, workspaceId, taskData) => {
  await ensureWorkspaceAccess(userId, workspaceId);

  // console.log("IS RECURRING:", taskData.isRecurring);
  const isRecurring = taskData.isRecurring === true;

  if (
    taskData.isRecurring !== undefined &&
    typeof taskData.isRecurring !== "boolean"
  ) {
    throw new ApiError(400, "isRecurring must be a boolean");
  }

  if (isRecurring && taskData.dueDate) {
    throw new ApiError(
      400,
      "Use recurrence.startsAt instead of dueDate for recurring tasks",
    );
  }

  const recurrenceData = isRecurring
    ? validateRecurrence(taskData.recurrence)
    : null;

  return prisma.$transaction(async (tx) => {
    const task = await createTask(
      {
        title: taskData.title,
        description: taskData.description ?? null,
        priority: taskData.priority ?? "MEDIUM",
        dueDate: isRecurring ? null : (taskData.dueDate ?? null),
        workspaceId,
        creatorId: userId,
        isTemplate: isRecurring,
      },
      tx,
    );

    let recurrence = null;

    if (isRecurring) {
      recurrence = await createTaskRecurrence(
        {
          templateTaskId: task.id,
          ...recurrenceData,
          nextRunAt: recurrenceData.startsAt,
          isActive: true,
        },
        tx,
      );
    }

    await createTaskActivity(
      {
        taskId: task.id,
        userId,
        action: "CREATED",
        newValue: task.title,
      },
      tx,
    );

    return isRecurring ? { ...task, recurrence } : task;
  });
};

export const getWorkspaceTasks = async (userId, workspaceId) => {
  await ensureWorkspaceAccess(userId, workspaceId);

  return findTasksByWorkspace(workspaceId);
};

export const getTaskDetails = async (userId, taskId) => {
  const { task } = await ensureTaskAccess(userId, taskId);

  return task;
};

export const updateWorkspaceTask = async (userId, taskId, taskData) => {
  const { task, membership } = await ensureTaskAccess(userId, taskId);

  ensureCanModify(userId, task, membership);

  const allowedFields = [
    "title",
    "description",
    "priority",
    "status",
    "dueDate",
  ];

  const data = Object.fromEntries(
    Object.entries(taskData).filter(([key]) => allowedFields.includes(key)),
  );

  if (Object.keys(data).length === 0) {
    throw new ApiError(400, "No valid task fields provided");
  }

  const activityData = { ...data };

  if (Object.hasOwn(data, "status")) {
    if (data.status === "COMPLETED") {
      data.completedAt =
        task.status === "COMPLETED" ? task.completedAt : new Date();
    } else {
      data.completedAt = null;
    }
  }

  return prisma.$transaction(async (tx) => {
    const updatedTask = await updateTaskById(taskId, data, tx);

    if (data.status === "COMPLETED") {
      await cancelPendingReminder(taskId, tx);
    }

    for (const [field, newValue] of Object.entries(activityData)) {
      const oldValue = task[field];

      if (formatValue(oldValue) === formatValue(newValue)) continue;

      await createTaskActivity(
        {
          taskId,
          userId,
          action: "UPDATED",
          field,
          oldValue: formatValue(oldValue),
          newValue: formatValue(newValue),
        },
        tx,
      );
    }

    return updatedTask;
  });
};

export const deleteWorkspaceTask = async (userId, taskId) => {
  const { task, membership } = await ensureTaskAccess(userId, taskId);

  ensureCanModify(userId, task, membership);

  await deleteTaskById(taskId);

  return { message: "Task deleted successfully" };
};

export const getTaskHistory = async (userId, taskId) => {
  await ensureTaskAccess(userId, taskId);

  return findTaskActivities(taskId);
};

export const addTaskLink = async (userId, taskId, linkData) => {
  const { task, membership } = await ensureTaskAccess(userId, taskId);

  ensureCanModify(userId, task, membership);

  const { url, title } = linkData;

  let parsedUrl;

  try {
    parsedUrl = new URL(url);
  } catch {
    throw new ApiError(400, "Invalid URL");
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    throw new ApiError(400, "Only HTTP and HTTPS links are allowed");
  }

  return createTaskLink({
    taskId,
    url: parsedUrl.toString(),
    title: title?.trim() || null,
    createdById: userId,
  });
};

// Get all links attached to a task
export const getTaskLinks = async (userId, taskId) => {
  await ensureTaskAccess(userId, taskId);

  return findTaskLinks(taskId);
};

// Delete a task link
export const removeTaskLink = async (userId, taskId, linkId) => {
  const { task, membership } = await ensureTaskAccess(userId, taskId);

  ensureCanModify(userId, task, membership);

  const link = await findTaskLinkById(linkId);

  if (!link || link.taskId !== taskId) {
    throw new ApiError(404, "Task link not found");
  }

  await deleteTaskLink(linkId);

  return { message: "Task link deleted successfully" };
};
