
import { describe, it, expect } from "vitest";
import { getNextOccurrenceDate } from "./recurrence.js";

describe("getNextOccurrenceDate", () => {
  const timezone = "UTC";

  it("calculates daily recurrence", () => {
    const result = getNextOccurrenceDate({
      startsAt: new Date("2026-12-04T10:00:00Z"),
      currentDate: new Date("2026-12-04T10:00:00Z"),
      frequency: "DAILY",
      timezone,
    });

    expect(result.toISOString()).toBe("2026-12-05T10:00:00.000Z");
  });

  it("calculates daily recurrence every 2 days", () => {
    const result = getNextOccurrenceDate({
      startsAt: new Date("2026-12-04T10:00:00Z"),
      currentDate: new Date("2026-12-05T10:00:00Z"),
      frequency: "DAILY",
      interval: 2,
      timezone,
    });

    expect(result.toISOString()).toBe("2026-12-06T10:00:00.000Z");
  });

  it("calculates weekly recurrence", () => {
    const result = getNextOccurrenceDate({
      startsAt: new Date("2026-12-04T10:00:00Z"),
      currentDate: new Date("2026-12-04T10:00:00Z"),
      frequency: "WEEKLY",
      daysOfWeek: [1],
      timezone,
    });

    expect(result.toISOString()).toBe("2026-12-07T10:00:00.000Z");
  });

  it("calculates every 2 weeks using the original start week", () => {
    const result = getNextOccurrenceDate({
      startsAt: new Date("2026-12-07T10:00:00Z"),
      currentDate: new Date("2026-12-08T10:00:00Z"),
      frequency: "WEEKLY",
      interval: 2,
      daysOfWeek: [1],
      timezone,
    });

    expect(result.toISOString()).toBe("2026-12-21T10:00:00.000Z");
  });

  it("calculates monthly recurrence", () => {
    const result = getNextOccurrenceDate({
      startsAt: new Date("2026-12-04T10:00:00Z"),
      currentDate: new Date("2026-12-04T10:00:00Z"),
      frequency: "MONTHLY",
      dayOfMonth: 10,
      timezone,
    });

    expect(result.toISOString()).toBe("2026-12-10T10:00:00.000Z");
  });

  it("handles the 31st in February", () => {
    const result = getNextOccurrenceDate({
      startsAt: new Date("2027-01-31T10:00:00Z"),
      currentDate: new Date("2027-01-31T10:00:00Z"),
      frequency: "MONTHLY",
      dayOfMonth: 31,
      timezone,
    });

    expect(result.toISOString()).toBe("2027-02-28T10:00:00.000Z");
  });

  it("moves to the next month when the scheduled day has passed", () => {
  const result = getNextOccurrenceDate({
    startsAt: new Date("2026-12-04T10:00:00Z"),
    currentDate: new Date("2026-12-11T10:00:00Z"),
    frequency: "MONTHLY",
    dayOfMonth: 10,
    timezone: "UTC",
  });

  expect(result.toISOString()).toBe("2027-01-10T10:00:00.000Z");
});

  it("rejects invalid intervals", () => {
    expect(() =>
      getNextOccurrenceDate({
        startsAt: new Date("2026-12-04T10:00:00Z"),
        currentDate: new Date("2026-12-04T10:00:00Z"),
        frequency: "DAILY",
        interval: 0,
        timezone,
      })
    ).toThrow("Interval must be a positive integer");
  });

  it("rejects invalid weekdays", () => {
    expect(() =>
      getNextOccurrenceDate({
        startsAt: new Date("2026-12-04T10:00:00Z"),
        currentDate: new Date("2026-12-04T10:00:00Z"),
        frequency: "WEEKLY",
        daysOfWeek: [8],
        timezone,
      })
    ).toThrow("Select valid weekdays from 0 to 6");
  });
});
