
import cron from "node-cron";
import { generateDueTaskOccurrences } from "../services/recurrence.service.js";

let isRunning = false;

export const startRecurrenceScheduler = () => {
  cron.schedule(
    "* * * * *",
    async () => {
      if (isRunning) {
        console.log("Previous recurrence job is still running. Skipping.");
        return;
      }

      isRunning = true;

      try {
        const result = await generateDueTaskOccurrences();

        console.log("Recurrence job completed:", result);
      } catch (error) {
        console.error("Recurrence scheduler error:", error);
      } finally {
        isRunning = false;
      }
    },
    {
      timezone: "Asia/Kolkata",
    }
  );

  console.log("Task recurrence scheduler started.");
};
