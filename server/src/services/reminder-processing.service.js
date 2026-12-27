
import {
  findDueReminders,
  updateReminder,
} from "../repositories/reminder.repository.js";

import { sendTaskReminderEmail } from "./reminder-email.service.js";

export const processDueReminders = async (now = new Date()) => {
  const reminders = await findDueReminders(now);

  const results = [];

  for (const reminder of reminders) {
    try {
      await sendTaskReminderEmail({
        to: reminder.task.creator.email,
        task: reminder.task,
      });

      await updateReminder(reminder.taskId, {
        status: "SENT",
        sentAt: new Date(),
        failureReason: null,
      });

      results.push({
        reminderId: reminder.id,
        status: "SENT",
      });
    } catch (error) {
      const failureReason = error.message.slice(0, 1000);

      try {
        await updateReminder(reminder.taskId, {
          status: "FAILED",
          failureReason,
        });
      } catch (updateError) {
        console.error(
          `Could not update reminder ${reminder.id}:`,
          updateError
        );
      }

      console.error(
        `Reminder delivery failed (${reminder.id}):`,
        error
      );

      results.push({
        reminderId: reminder.id,
        status: "FAILED",
        error: failureReason,
      });
    }
  }

  return {
    processed: reminders.length,
    sent: results.filter((item) => item.status === "SENT").length,
    failed: results.filter((item) => item.status === "FAILED").length,
    results,
  };
};
