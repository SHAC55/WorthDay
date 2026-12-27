
import cron from "node-cron";
import { processDueReminders } from "../services/reminder-processing.service.js";

let isRunning = false;

export const startReminderScheduler = () => {
  cron.schedule(
    "* * * * *",
    async () => {
      if (isRunning) {
        console.log("Previous reminder job is still running. Skipping.");
        return;
      }

      isRunning = true;

      try {
        const result = await processDueReminders();

        console.log("Reminder job completed:", result);
      } catch (error) {
        console.error("Reminder scheduler error:", error);
      } finally {
        isRunning = false;
      }
    },
    {
      timezone: "Asia/Kolkata",
    }
  );

  console.log("Task reminder scheduler started.");
};
