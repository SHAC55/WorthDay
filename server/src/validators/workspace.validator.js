
import { z } from "zod";

export const createWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Workspace name is required")
    .max(60, "Workspace name cannot exceed 60 characters"),

  type: z
    .enum(["PERSONAL", "FREELANCER"])
    .default("PERSONAL"),

  currency: z
    .string()
    .trim()
    .length(3, "Currency must be a 3-letter code")
    .regex(/^[A-Z]{3}$/, "Currency must contain uppercase letters")
    .default("INR"),
});

export const workspaceIdSchema = z.object({
  workspaceId: z
    .string()
    .trim()
    .min(1, "Workspace ID is required")
    .max(100, "Invalid workspace ID"),
});

export const updateWorkspaceSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Workspace name cannot be empty")
      .max(60, "Workspace name cannot exceed 60 characters")
      .optional(),

    currency: z
      .string()
      .trim()
      .length(3, "Currency must be a 3-letter code")
      .regex(/^[A-Z]{3}$/, "Currency must contain uppercase letters")
      .optional(),
  })
  .refine(
    (data) => data.name !== undefined || data.currency !== undefined,
    {
      message: "At least one field is required to update",
    }
  );
