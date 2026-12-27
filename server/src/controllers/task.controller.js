
import {
  createWorkspaceTask,
  getWorkspaceTasks,
  getTaskDetails,
  updateWorkspaceTask,
  deleteWorkspaceTask,
  getTaskHistory,
  addTaskLink,
  getTaskLinks,
  removeTaskLink,
} from "../services/task.service.js";

export const createTask = async (req, res, next) => {
  try {
    // console.log("TASK REQUEST BODY:", req.body);

    const task = await createWorkspaceTask(
      req.user.id,
      req.params.workspaceId,
      req.body
    );

    console.log("TASK SERVICE RESPONSE:", task);

    res.status(201).json({
      success: true,
      message: "Task created successfully",
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

export const getWorkspaceTasksController = async (req, res, next) => {
  try {
    const tasks = await getWorkspaceTasks(
      req.user.id,
      req.params.workspaceId
    );

    res.status(200).json({
      success: true,
      data: tasks,
    });
  } catch (error) {
    next(error);
  }
};

export const getTaskDetailsController = async (req, res, next) => {
  try {
    const task = await getTaskDetails(req.user.id, req.params.taskId);

    res.status(200).json({
      success: true,
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (req, res, next) => {
  try {
    const task = await updateWorkspaceTask(
      req.user.id,
      req.params.taskId,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "Task updated successfully",
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteTask = async (req, res, next) => {
  try {
    const result = await deleteWorkspaceTask(
      req.user.id,
      req.params.taskId
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getTaskHistoryController = async (req, res, next) => {
  try {
    const history = await getTaskHistory(
      req.user.id,
      req.params.taskId
    );

    res.status(200).json({
      success: true,
      data: history,
    });
  } catch (error) {
    next(error);
  }
};

// Add link to task
export const addTaskLinkController = async (req, res, next) => {
  try {
    const link = await addTaskLink(
      req.user.id,
      req.params.taskId,
      req.body
    );

    res.status(201).json({
      success: true,
      message: "Task link added successfully",
      data: link,
    });
  } catch (error) {
    next(error);
  }
};

// Get task links
export const getTaskLinksController = async (req, res, next) => {
  try {
    const links = await getTaskLinks(
      req.user.id,
      req.params.taskId
    );

    res.status(200).json({
      success: true,
      data: links,
    });
  } catch (error) {
    next(error);
  }
};

// Delete task link
export const deleteTaskLinkController = async (req, res, next) => {
  try {
    const result = await removeTaskLink(
      req.user.id,
      req.params.taskId,
      req.params.linkId
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};