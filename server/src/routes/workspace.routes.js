
import { Router } from "express";

import {
  createWorkspaceController,
  deleteWorkspaceController,
  getUserWorkspacesController,
  getWorkspaceDetailsController,
  updateWorkspaceController,
} from "../controllers/workspace.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

import {
  createWorkspaceSchema,
  updateWorkspaceSchema,
  workspaceIdSchema,
} from "../validators/workspace.validator.js";

const router = Router();

router.post(
  "/",
  authenticate,
  validate(createWorkspaceSchema),
  createWorkspaceController
);

router.get(
  "/",
  authenticate,
  getUserWorkspacesController
);

router.get(
  "/:workspaceId",
  authenticate,
  getWorkspaceDetailsController
);

router.patch(
  "/:workspaceId",
  authenticate,
  validate(updateWorkspaceSchema),
  updateWorkspaceController
);

router.delete(
  "/:workspaceId",
  authenticate,
  deleteWorkspaceController
);

export default router;
