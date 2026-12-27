
import { describe, it, expect, vi, beforeEach } from "vitest";

const { prismaMock, repositoryMocks } = vi.hoisted(() => ({
  prismaMock: {
    $transaction: vi.fn(),
  },
  repositoryMocks: {
    findActiveRecurrencesDue: vi.fn(),
    createTaskOccurrences: vi.fn(),
    updateTaskRecurrence: vi.fn(),
  },
}));

vi.mock("../config/database.js", () => ({
  default: prismaMock,
}));

vi.mock("../repositories/task.repository.js", () => repositoryMocks);

import { generateDueTaskOccurrences } from "./recurrence.service.js";

describe("generateDueTaskOccurrences", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    prismaMock.$transaction.mockImplementation(async (callback) =>
      callback(prismaMock)
    );

    // Mimic Prisma createMany(): count equals inserted rows.
    repositoryMocks.createTaskOccurrences.mockImplementation(
      async (data) => ({
        count: data.length,
      })
    );

    repositoryMocks.updateTaskRecurrence.mockResolvedValue({});
  });

  it("generates overdue daily task occurrences", async () => {
    const recurrence = {
      id: "recurrence-1",
      frequency: "DAILY",
      interval: 1,
      daysOfWeek: [],
      dayOfMonth: null,
      timezone: "UTC",
      startsAt: new Date("2026-12-01T10:00:00Z"),
      nextRunAt: new Date("2026-12-01T10:00:00Z"),
      endsAt: null,
      isActive: true,
      templateTask: {
        title: "Daily exercise",
        description: "Exercise for 30 minutes",
        priority: "MEDIUM",
        workspaceId: "workspace-1",
        creatorId: "user-1",
      },
    };

    repositoryMocks.findActiveRecurrencesDue.mockResolvedValue([
      recurrence,
    ]);

    const now = new Date("2026-12-03T10:00:00Z");

    const result = await generateDueTaskOccurrences(now);

    expect(result.processed).toBe(1);
    expect(result.results[0].generatedCount).toBe(3);

    expect(repositoryMocks.createTaskOccurrences).toHaveBeenCalledOnce();

    const generatedTasks =
      repositoryMocks.createTaskOccurrences.mock.calls[0][0];

    expect(generatedTasks).toHaveLength(3);

    expect(generatedTasks[0]).toMatchObject({
      title: "Daily exercise",
      status: "TODO",
      priority: "MEDIUM",
      workspaceId: "workspace-1",
      creatorId: "user-1",
      isTemplate: false,
      recurrenceId: "recurrence-1",
    });

    expect(generatedTasks.map((task) => task.dueDate)).toEqual([
      new Date("2026-12-01T10:00:00Z"),
      new Date("2026-12-02T10:00:00Z"),
      new Date("2026-12-03T10:00:00Z"),
    ]);

    expect(repositoryMocks.updateTaskRecurrence).toHaveBeenCalledWith(
      "recurrence-1",
      {
        nextRunAt: new Date("2026-12-04T10:00:00Z"),
        isActive: true,
      },
      prismaMock
    );
  });

  it("does not generate tasks when no recurrence is due", async () => {
    repositoryMocks.findActiveRecurrencesDue.mockResolvedValue([]);

    const result = await generateDueTaskOccurrences(
      new Date("2026-12-03T10:00:00Z")
    );

    expect(result.processed).toBe(0);
    expect(result.results).toEqual([]);

    expect(repositoryMocks.createTaskOccurrences).not.toHaveBeenCalled();
    expect(repositoryMocks.updateTaskRecurrence).not.toHaveBeenCalled();
  });

  it("deactivates recurrence after its end date", async () => {
    const recurrence = {
      id: "recurrence-2",
      frequency: "DAILY",
      interval: 1,
      daysOfWeek: [],
      dayOfMonth: null,
      timezone: "UTC",
      startsAt: new Date("2026-12-01T10:00:00Z"),
      nextRunAt: new Date("2026-12-01T10:00:00Z"),
      endsAt: new Date("2026-12-02T10:00:00Z"),
      isActive: true,
      templateTask: {
        title: "Daily reading",
        description: null,
        priority: "LOW",
        workspaceId: "workspace-1",
        creatorId: "user-1",
      },
    };

    repositoryMocks.findActiveRecurrencesDue.mockResolvedValue([
      recurrence,
    ]);

    const result = await generateDueTaskOccurrences(
      new Date("2026-12-05T10:00:00Z")
    );

    expect(result.results[0].generatedCount).toBe(2);

    const generatedTasks =
      repositoryMocks.createTaskOccurrences.mock.calls[0][0];

    expect(generatedTasks).toHaveLength(2);

    expect(repositoryMocks.updateTaskRecurrence).toHaveBeenCalledWith(
      "recurrence-2",
      {
        nextRunAt: null,
        isActive: false,
      },
      prismaMock
    );
  });

  it("continues processing when one recurrence fails", async () => {
    const recurrence = {
      id: "recurrence-3",
      frequency: "INVALID",
      interval: 1,
      daysOfWeek: [],
      dayOfMonth: null,
      timezone: "UTC",
      startsAt: new Date("2026-12-01T10:00:00Z"),
      nextRunAt: new Date("2026-12-01T10:00:00Z"),
      endsAt: null,
      isActive: true,
      templateTask: {
        title: "Invalid task",
        description: null,
        priority: "MEDIUM",
        workspaceId: "workspace-1",
        creatorId: "user-1",
      },
    };

    repositoryMocks.findActiveRecurrencesDue.mockResolvedValue([
      recurrence,
    ]);

    const result = await generateDueTaskOccurrences(
      new Date("2026-12-03T10:00:00Z")
    );

    expect(result.processed).toBe(1);
    expect(result.results[0].generatedCount).toBe(0);
    expect(result.results[0].error).toBe(
      "Unsupported recurrence frequency"
    );

    expect(repositoryMocks.createTaskOccurrences).not.toHaveBeenCalled();
  });
});
