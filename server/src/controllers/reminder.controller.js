
import {
  setTaskReminder,
  getTaskReminder,
  cancelTaskReminder,
} from "../services/reminder.service.js";

export const createTaskReminderController = async (req, res, next) => {
  try {
    const reminder = await setTaskReminder(
      req.user.id,
      req.params.taskId,
      req.body.remindAt
    );

    res.status(201).json({
      success: true,
      message: "Reminder scheduled successfully",
      data: reminder,
    });
  } catch (error) {
    next(error);
  }
};

export const getTaskReminderController = async (req, res, next) => {
  try {
    const reminder = await getTaskReminder(
      req.user.id,
      req.params.taskId
    );

    res.status(200).json({
      success: true,
      data: reminder,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelTaskReminderController = async (req, res, next) => {
  try {
    const reminder = await cancelTaskReminder(
      req.user.id,
      req.params.taskId
    );

    res.status(200).json({
      success: true,
      message: "Reminder cancelled successfully",
      data: reminder,
    });
  } catch (error) {
    next(error);
  }
};
