import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

import {
  createTask,
  getWorkspaceTasksController,
  getTaskDetailsController,
  updateTask,
  deleteTask,
  getTaskHistoryController,
  addTaskLinkController,
  getTaskLinksController,
  deleteTaskLinkController,
} from "../controllers/task.controller.js";

import {
  createTaskSchema,
  updateTaskSchema,
  taskIdSchema,
  workspaceIdSchema,
  createTaskLinkSchema,
  getTaskLinksSchema,
  deleteTaskLinkSchema,
  cancelTaskReminderSchema,
  createTaskReminderSchema,
  getTaskReminderSchema,
} from "../validators/task.validator.js";
import { cancelTaskReminderController, createTaskReminderController, getTaskReminderController } from "../controllers/reminder.controller.js";

const router = Router();

router.use(authenticate);

// Workspace task routes
router.post(
  "/workspaces/:workspaceId/tasks",
  validate(createTaskSchema),
  createTask,
);

router.get(
  "/workspaces/:workspaceId/tasks",
  validate(workspaceIdSchema),
  getWorkspaceTasksController,
);

// Individual task routes
router.get("/:taskId", validate(taskIdSchema), getTaskDetailsController);

router.patch("/:taskId", validate(updateTaskSchema), updateTask);

router.delete("/:taskId", validate(taskIdSchema), deleteTask);

router.get(
  "/:taskId/history",
  validate(taskIdSchema),
  getTaskHistoryController,
);

// Task link routes
router.post(
  "/:taskId/links",
  validate(createTaskLinkSchema),
  addTaskLinkController
);

router.get(
  "/:taskId/links",
  validate(getTaskLinksSchema),
  getTaskLinksController
);

router.delete(
  "/:taskId/links/:linkId",
  validate(deleteTaskLinkSchema),
  deleteTaskLinkController
);

// Task reminder routes
router.post(
  "/:taskId/reminder",
  validate(createTaskReminderSchema),
  createTaskReminderController
);

router.get(
  "/:taskId/reminder",
  validate(getTaskReminderSchema),
  getTaskReminderController
);

router.delete(
  "/:taskId/reminder",
  validate(cancelTaskReminderSchema),
  cancelTaskReminderController  
);

export default router;
