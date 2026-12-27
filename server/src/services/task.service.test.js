
import { describe, it, expect, vi, beforeEach } from "vitest";

const { prismaMock, taskRepositoryMocks, workspaceRepositoryMocks } =
  vi.hoisted(() => ({
    prismaMock: {
      $transaction: vi.fn(),
    },
    taskRepositoryMocks: {
      createTask: vi.fn(),
      createTaskRecurrence: vi.fn(),
      findTasksByWorkspace: vi.fn(),
      findTaskById: vi.fn(),
      updateTaskById: vi.fn(),
      deleteTaskById: vi.fn(),
      createTaskActivity: vi.fn(),
      findTaskActivities: vi.fn(),
    },
    workspaceRepositoryMocks: {
      findWorkspaceMembership: vi.fn(),
    },
  }));

vi.mock("../config/database.js", () => ({
  default: prismaMock,
}));

vi.mock("../repositories/task.repository.js", () => taskRepositoryMocks);

vi.mock("../repositories/workspace.repository.js", () => workspaceRepositoryMocks);

import { createWorkspaceTask } from "./task.service.js";

describe("createWorkspaceTask", () => {
  const userId = "user-1";
  const workspaceId = "workspace-1";

  const normalTaskData = {
    title: "Complete project",
    description: "Finish the backend",
    priority: "HIGH",
    dueDate: "2026-12-10T10:00:00.000Z",
  };

  beforeEach(() => {
    vi.clearAllMocks();

    workspaceRepositoryMocks.findWorkspaceMembership.mockResolvedValue({
      role: "OWNER",
    });

    prismaMock.$transaction.mockImplementation(async (callback) =>
      callback(prismaMock)
    );

    taskRepositoryMocks.createTask.mockResolvedValue({
      id: "task-1",
      title: "Complete project",
      isTemplate: false,
    });

    taskRepositoryMocks.createTaskRecurrence.mockResolvedValue({
      id: "recurrence-1",
      frequency: "DAILY",
    });

    taskRepositoryMocks.createTaskActivity.mockResolvedValue({});
  });

  it("creates a normal task", async () => {
    const result = await createWorkspaceTask(
      userId,
      workspaceId,
      normalTaskData
    );

    expect(taskRepositoryMocks.createTask).toHaveBeenCalledWith(
      {
        title: "Complete project",
        description: "Finish the backend",
        priority: "HIGH",
        dueDate: normalTaskData.dueDate,
        workspaceId,
        creatorId: userId,
        isTemplate: false,
      },
      prismaMock
    );

    expect(taskRepositoryMocks.createTaskRecurrence).not.toHaveBeenCalled();

    expect(taskRepositoryMocks.createTaskActivity).toHaveBeenCalledOnce();

    expect(result.id).toBe("task-1");
  });

  it("creates a recurring task and recurrence rule", async () => {
    const taskData = {
      title: "Daily exercise",
      description: "Exercise for 30 minutes",
      priority: "MEDIUM",
      isRecurring: true,
      recurrence: {
        frequency: "DAILY",
        interval: 1,
        startsAt: "2026-12-10T10:00:00.000Z",
        endsAt: null,
        timezone: "Asia/Kolkata",
      },
    };

    const result = await createWorkspaceTask(
      userId,
      workspaceId,
      taskData
    );

    expect(taskRepositoryMocks.createTask).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Daily exercise",
        isTemplate: true,
        dueDate: null,
        workspaceId,
        creatorId: userId,
      }),
      prismaMock
    );

    expect(taskRepositoryMocks.createTaskRecurrence).toHaveBeenCalledWith(
      expect.objectContaining({
        templateTaskId: "task-1",
        frequency: "DAILY",
        interval: 1,
        startsAt: new Date("2026-12-10T10:00:00.000Z"),
        nextRunAt: new Date("2026-12-10T10:00:00.000Z"),
        isActive: true,
        timezone: "Asia/Kolkata",
      }),
      prismaMock
    );

    expect(taskRepositoryMocks.createTaskActivity).toHaveBeenCalledOnce();

    expect(result.recurrence).toEqual({
      id: "recurrence-1",
      frequency: "DAILY",
    });
  });

  it("rejects an invalid recurrence frequency", async () => {
    const taskData = {
      title: "Invalid task",
      isRecurring: true,
      recurrence: {
        frequency: "YEARLY",
        interval: 1,
        startsAt: "2026-12-10T10:00:00.000Z",
      },
    };

    await expect(
      createWorkspaceTask(userId, workspaceId, taskData)
    ).rejects.toThrow("Invalid recurrence frequency");

    expect(taskRepositoryMocks.createTask).not.toHaveBeenCalled();
    expect(taskRepositoryMocks.createTaskRecurrence).not.toHaveBeenCalled();
  });

  it("rejects recurring tasks without recurrence details", async () => {
    const taskData = {
      title: "Daily exercise",
      isRecurring: true,
    };

    await expect(
      createWorkspaceTask(userId, workspaceId, taskData)
    ).rejects.toThrow("Recurrence details are required");

    expect(taskRepositoryMocks.createTask).not.toHaveBeenCalled();
  });

  it("rejects users without workspace access", async () => {
    workspaceRepositoryMocks.findWorkspaceMembership.mockResolvedValue(null);

    await expect(
      createWorkspaceTask(userId, workspaceId, normalTaskData)
    ).rejects.toThrow("You do not have access to this workspace");

    expect(taskRepositoryMocks.createTask).not.toHaveBeenCalled();
  });

  it("does not create activity if recurrence creation fails", async () => {
    const taskData = {
      title: "Daily exercise",
      isRecurring: true,
      recurrence: {
        frequency: "DAILY",
        interval: 1,
        startsAt: "2026-12-10T10:00:00.000Z",
        timezone: "Asia/Kolkata",
      },
    };

    taskRepositoryMocks.createTaskRecurrence.mockRejectedValue(
      new Error("Database error")
    );

    await expect(
      createWorkspaceTask(userId, workspaceId, taskData)
    ).rejects.toThrow("Database error");

    expect(taskRepositoryMocks.createTask).toHaveBeenCalledOnce();
    expect(taskRepositoryMocks.createTaskActivity).not.toHaveBeenCalled();
  });
});
