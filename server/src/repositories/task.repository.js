
import prisma from "../config/database.js";

// Create a normal task or recurrence template.
export const createTask = async (data, tx = prisma) => {
  return tx.task.create({ data });
};

// Fetch workspace tasks, excluding recurrence templates.
export const findTasksByWorkspace = async (workspaceId) => {
  return prisma.task.findMany({
    where: {
      workspaceId,
      isTemplate: false,
    },
    include: {
      creator: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};

export const findTaskById = async (taskId, tx = prisma) => {
  return tx.task.findUnique({
    where: { id: taskId },
    include: {
      creator: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
};

export const updateTaskById = async (taskId, data, tx = prisma) => {
  return tx.task.update({
    where: { id: taskId },
    data,
  });
};

export const deleteTaskById = async (taskId, tx = prisma) => {
  return tx.task.delete({
    where: { id: taskId },
  });
};

// Create recurrence rule.
export const createTaskRecurrence = async (data, tx = prisma) => {
  return tx.taskRecurrence.create({
    data,
  });
};

// Find recurrence rules that are due for processing.
export const findActiveRecurrencesDue = async (now = new Date(), tx = prisma) =>
  tx.taskRecurrence.findMany({
    where: {
      isActive: true,
      nextRunAt: { lte: now },
    },
    include: { templateTask: true },
    orderBy: { nextRunAt: "asc" },
  });

// Create generated task occurrences without inserting duplicates.
export const createTaskOccurrences = async (data, tx = prisma) => {
  return tx.task.createMany({
    data,
    skipDuplicates: true,
  });
};

// Update recurrence schedule.
export const updateTaskRecurrence = async (id, data, tx = prisma) => {
  return tx.taskRecurrence.update({
    where: { id },
    data,
  });
};

export const createTaskActivity = async (data, tx = prisma) => {
  return tx.taskActivity.create({
    data,
  });
};

export const findTaskActivities = async (taskId) => {
  return prisma.taskActivity.findMany({
    where: { taskId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
};

export const createTaskLink = async (data, tx = prisma) =>
  tx.taskLink.create({ data });

export const findTaskLinks = async (taskId) =>
  prisma.taskLink.findMany({
    where: { taskId },
    orderBy: { createdAt: "desc" },
  });

export const deleteTaskLink = async (linkId) =>
  prisma.taskLink.delete({
    where: { id: linkId },
  });

export const findTaskLinkById = async (linkId) =>
  prisma.taskLink.findUnique({
    where: { id: linkId },
  });