
import prisma from "../config/database.js";

import {
  findActiveRecurrencesDue,
  createTaskOccurrences,
  updateTaskRecurrence,
} from "../repositories/task.repository.js";

import { getNextOccurrenceDate } from "../utils/recurrence.js";

const MAX_OCCURRENCES_PER_RUN = 100;

const buildOccurrence = (recurrence, scheduledDate) => {
  const template = recurrence.templateTask;

  return {
    title: template.title,
    description: template.description,
    status: "TODO",
    priority: template.priority,
    dueDate: scheduledDate,
    completedAt: null,
    workspaceId: template.workspaceId,
    creatorId: template.creatorId,
    isTemplate: false,
    recurrenceId: recurrence.id,
    occurrenceDate: scheduledDate,
  };
};

const processRecurrence = async (recurrence, now) => {
  return prisma.$transaction(async (tx) => {
    const occurrences = [];

    let scheduledDate = new Date(recurrence.nextRunAt);
    let nextRunAt = null;
    let isActive = recurrence.isActive;

    const endsAt = recurrence.endsAt
      ? new Date(recurrence.endsAt)
      : null;

    // Generate all overdue occurrences, up to the safety limit.
    while (
      scheduledDate <= now &&
      (!endsAt || scheduledDate <= endsAt) &&
      occurrences.length < MAX_OCCURRENCES_PER_RUN
    ) {
      // Add the occurrence BEFORE moving to the next date.
      occurrences.push(
        buildOccurrence(recurrence, scheduledDate)
      );

      scheduledDate = getNextOccurrenceDate({
        currentDate: scheduledDate,
        startsAt: new Date(recurrence.startsAt),
        frequency: recurrence.frequency,
        interval: recurrence.interval,
        daysOfWeek: recurrence.daysOfWeek,
        dayOfMonth: recurrence.dayOfMonth,
        timezone: recurrence.timezone,
      });
    }

    // Deactivate if the next occurrence exceeds the end date.
    if (endsAt && scheduledDate > endsAt) {
      isActive = false;
    } else {
      // If the safety limit was reached, this may still be overdue.
      // The next cron run can continue processing it.
      nextRunAt = scheduledDate;
    }

    let generatedCount = 0;

    // Insert all generated occurrences in one database operation.
    if (occurrences.length > 0) {
      const insertionResult = await createTaskOccurrences(
        occurrences,
        tx
      );

      generatedCount = insertionResult.count;
    }

    // Update the recurrence schedule in the same transaction.
    await updateTaskRecurrence(
      recurrence.id,
      {
        nextRunAt,
        isActive,
      },
      tx
    );

    return {
      recurrenceId: recurrence.id,
      generatedCount,
      nextRunAt,
      isActive,
    };
  });
};

export const generateDueTaskOccurrences = async (now = new Date()) => {
  const recurrences = await findActiveRecurrencesDue(now);

  const results = [];

  for (const recurrence of recurrences) {
    try {
      const result = await processRecurrence(recurrence, now);
      results.push(result);
    } catch (error) {
      results.push({
        recurrenceId: recurrence.id,
        generatedCount: 0,
        error: error.message,
      });
    }
  }

  return {
    processed: recurrences.length,
    results,
  };
};
