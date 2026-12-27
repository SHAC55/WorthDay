
import { z } from "zod";

const taskPriority = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);
const taskStatus = z.enum(["TODO", "IN_PROGRESS", "COMPLETED"]);

const optionalDate = z
  .string()
  .datetime({ offset: true })
  .nullable()
  .optional();

const recurrenceSchema = z.object({
  frequency: z.enum(["DAILY", "WEEKLY", "MONTHLY"]),
  interval: z.number().int().positive().default(1),
  startsAt: z.string().datetime({ offset: true }),
  endsAt: z
    .string()
    .datetime({ offset: true })
    .nullable()
    .optional(),
  daysOfWeek: z
    .array(z.number().int().min(0).max(6))
    .optional()
    .default([]),
  dayOfMonth: z
    .number()
    .int()
    .min(1)
    .max(31)
    .nullable()
    .optional(),
  timezone: z.string().min(1).optional().default("Asia/Kolkata"),
});

const taskIdParams = z.object({
  taskId: z.string().min(1, "Task ID is required"),
});

const workspaceIdParams = z.object({
  workspaceId: z.string().min(1, "Workspace ID is required"),
});

const taskBody = z
  .object({
    title: z.string().trim().min(1).max(150),
    description: z.string().trim().max(2000).nullable().optional(),
    priority: taskPriority.optional(),
    dueDate: optionalDate,

    // Recurrence fields
    isRecurring: z.boolean().optional().default(false),
    recurrence: recurrenceSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.isRecurring && !data.recurrence) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["recurrence"],
        message: "Recurrence details are required",
      });
    }

    if (data.isRecurring && data.dueDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dueDate"],
        message: "Use recurrence.startsAt instead of dueDate",
      });
    }

    if (
      data.isRecurring &&
      data.recurrence?.frequency === "WEEKLY" &&
      (!data.recurrence.daysOfWeek ||
        data.recurrence.daysOfWeek.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["recurrence", "daysOfWeek"],
        message: "Select at least one weekday",
      });
    }
  });

const updateTaskBody = z
  .object({
    title: z.string().trim().min(1).max(150).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    priority: taskPriority.optional(),
    status: taskStatus.optional(),
    dueDate: optionalDate,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const createTaskSchema = z.object({
  params: workspaceIdParams,
  body: taskBody,
});

export const updateTaskSchema = z.object({
  params: taskIdParams,
  body: updateTaskBody,
});

export const taskIdSchema = z.object({
  params: taskIdParams,
});

export const workspaceIdSchema = z.object({
  params: workspaceIdParams,
});

const taskLinkParams = z.object({
  taskId: z.string().min(1, "Task ID is required"),
});

const taskLinkDeleteParams = z.object({
  taskId: z.string().min(1, "Task ID is required"),
  linkId: z.string().min(1, "Link ID is required"),
});

const taskLinkBody = z.object({
  url: z
    .string()
    .trim()
    .url("Please provide a valid URL")
    .refine((value) => {
      try {
        return ["http:", "https:"].includes(new URL(value).protocol);
      } catch {
        return false;
      }
    }, "Only HTTP and HTTPS URLs are allowed"),

  title: z.string().trim().max(150).optional(),
});

export const createTaskLinkSchema = z.object({
  params: taskLinkParams,
  body: taskLinkBody,
});

export const getTaskLinksSchema = z.object({
  params: taskLinkParams,
});

export const deleteTaskLinkSchema = z.object({
  params: taskLinkDeleteParams,
});

const reminderBody = z.object({
  remindAt: z.string().datetime({ offset: true }),
});

export const createTaskReminderSchema = z.object({
  params: taskIdParams,
  body: reminderBody,
});

export const getTaskReminderSchema = z.object({
  params: taskIdParams,
});

export const cancelTaskReminderSchema = z.object({
  params: taskIdParams,
});