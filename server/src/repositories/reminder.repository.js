import prisma from "../config/database.js";

export const createReminder = async (data, tx = prisma) =>
  tx.taskReminder.create({ data });

export const findReminderByTaskId = async (taskId) =>
  prisma.taskReminder.findUnique({
    where: { taskId },
  });

export const findReminderById = async (id) =>
  prisma.taskReminder.findUnique({
    where: { id },
  });

export const updateReminder = async (taskId, data, tx = prisma) =>
  tx.taskReminder.update({
    where: { taskId },
    data,
  });

export const deleteReminder = async (taskId, tx = prisma) =>
  tx.taskReminder.delete({
    where: { taskId },
  });

export const findDueReminders = async (now = new Date(), tx = prisma) =>
  tx.taskReminder.findMany({
    where: {
      status: "PENDING",
      remindAt: { lte: now },
      task: {
        status: { not: "COMPLETED" },
      },
    },
    include: {
      task: {
        include: {
          creator: true,
        },
      },
    },
    orderBy: {
      remindAt: "asc",
    },
  });

export const cancelPendingReminder = async (taskId, tx = prisma) =>
  tx.taskReminder.updateMany({
    where: {
      taskId,
      status: "PENDING",
    },
    data: {
      status: "CANCELLED",
    },
  });
