import app from "./app.js";
import { env } from "./config/env.js";
import prisma from "./config/database.js";
import { startRecurrenceScheduler } from "./schedulers/recurrence.scheduler.js";
import { startReminderScheduler } from "./services/reminder.scheduler.js";


const startServer = async () => {
  try {
    await prisma.$connect();

    console.log("Database connected successfully");

    app.listen(env.port, () => {
      console.log(`server running on http://localhost:${env.port}`);
      startRecurrenceScheduler();
      startReminderScheduler();
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
