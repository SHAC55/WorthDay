
import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  differenceInCalendarWeeks,
  getDay,
  getDaysInMonth,
  set,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns";

import { toZonedTime, fromZonedTime } from "date-fns-tz";

const DEFAULT_TIMEZONE = "Asia/Kolkata";

const isValidDate = (date) =>
  date instanceof Date && !Number.isNaN(date.getTime());

const getLocalDate = (date, timezone) =>
  toZonedTime(date, timezone);

const getUtcDate = (date, timezone) =>
  fromZonedTime(date, timezone);

const preserveTime = (targetDate, referenceDate) =>
  set(targetDate, {
    hours: referenceDate.getHours(),
    minutes: referenceDate.getMinutes(),
    seconds: referenceDate.getSeconds(),
    milliseconds: referenceDate.getMilliseconds(),
  });

export const getNextOccurrenceDate = ({
  currentDate,
  startsAt,
  frequency,
  interval = 1,
  daysOfWeek = [],
  dayOfMonth,
  timezone = DEFAULT_TIMEZONE,
}) => {
  if (!isValidDate(currentDate)) {
    throw new Error("Invalid current date");
  }

  if (!isValidDate(startsAt)) {
    throw new Error("Invalid recurrence start date");
  }

  if (!Number.isInteger(interval) || interval < 1) {
    throw new Error("Interval must be a positive integer");
  }

  const current = getLocalDate(currentDate, timezone);
  const start = getLocalDate(startsAt, timezone);

  const localStart = startOfDay(start);

  if (current < start) {
    return new Date(startsAt);
  }

  // DAILY
  if (frequency === "DAILY") {
    const daysPassed = differenceInCalendarDays(
      startOfDay(current),
      localStart
    );

    const intervalsPassed = Math.floor(daysPassed / interval) + 1;

    const nextDate = addDays(
      localStart,
      intervalsPassed * interval
    );

    return getUtcDate(preserveTime(nextDate, start), timezone);
  }

  // WEEKLY
  if (frequency === "WEEKLY") {
    if (
      !Array.isArray(daysOfWeek) ||
      daysOfWeek.length === 0 ||
      daysOfWeek.some(
        (day) => !Number.isInteger(day) || day < 0 || day > 6
      )
    ) {
      throw new Error("Select valid weekdays from 0 to 6");
    }

    const selectedDays = [...new Set(daysOfWeek)].sort(
      (a, b) => a - b
    );

    const startWeek = startOfWeek(localStart, { weekStartsOn: 0 });

    // Search forward for the next valid scheduled weekday.
    for (let offset = 1; offset <= interval * 7 + 7; offset++) {
      const candidate = addDays(startOfDay(current), offset);

      const weekDifference = differenceInCalendarWeeks(
        startOfWeek(candidate, { weekStartsOn: 0 }),
        startWeek,
        { weekStartsOn: 0 }
      );

      if (weekDifference < 0 || weekDifference % interval !== 0) {
        continue;
      }

      if (
        selectedDays.includes(getDay(candidate)) &&
        candidate >= localStart
      ) {
        return getUtcDate(preserveTime(candidate, start), timezone);
      }
    }

    throw new Error("Unable to calculate next weekly occurrence");
  }

  // MONTHLY
  if (frequency === "MONTHLY") {
    const targetDay = dayOfMonth ?? start.getDate();

    if (
      !Number.isInteger(targetDay) ||
      targetDay < 1 ||
      targetDay > 31
    ) {
      throw new Error("Day of month must be between 1 and 31");
    }

    const startMonth = startOfMonth(start);
    const currentMonth = startOfMonth(current);

    const monthsPassed =
      (currentMonth.getFullYear() - startMonth.getFullYear()) * 12 +
      currentMonth.getMonth() -
      startMonth.getMonth();

    let intervalsPassed = Math.max(
      0,
      Math.floor(monthsPassed / interval)
    );

    for (let attempt = 0; attempt < 2; attempt++) {
      const targetMonth = addMonths(
        startMonth,
        intervalsPassed * interval
      );

      const actualDay = Math.min(
        targetDay,
        getDaysInMonth(targetMonth)
      );

      const candidate = set(targetMonth, {
        date: actualDay,
      });

      const nextDate = preserveTime(candidate, start);

      if (nextDate > current && nextDate >= start) {
        return getUtcDate(nextDate, timezone);
      }

      intervalsPassed++;
    }

    throw new Error("Unable to calculate next monthly occurrence");
  }

  throw new Error("Unsupported recurrence frequency");
};
