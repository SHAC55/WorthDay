
import ApiError from "../utils/ApiError.js";

import {
  createWorkspace,
  deleteWorkspace,
  getUserWorkspaces,
  getWorkspaceDetails,
  updateWorkspace,
} from "../services/workspace.service.js";

export const createWorkspaceController = async (req, res, next) => {
  try {
    const workspace = await createWorkspace(
      req.user.id,
      req.body
    );

    res.status(201).json({
      success: true,
      message: "Workspace created successfully",
      data: workspace,
    });
  } catch (error) {
    next(error);
  }
};

export const getUserWorkspacesController = async (
  req,
  res,
  next
) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      throw new ApiError(401, "Authentication required");
    }

    const workspaces = await getUserWorkspaces(userId);

    return res.status(200).json({
      success: true,
      message: "Workspaces fetched successfully",
      data: workspaces,
    });
  } catch (error) {
    next(error);
  }
};

export const getWorkspaceDetailsController = async (req, res, next) => {
  try {
    const workspace = await getWorkspaceDetails(
      req.user.id,
      req.params.workspaceId
    );

    res.status(200).json({
      success: true,
      data: workspace,
    });
  } catch (error) {
    next(error);
  }
};


export const updateWorkspaceController = async (req, res, next) => {
  try {
    const workspace = await updateWorkspace(
      req.user.id,
      req.params.workspaceId,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "Workspace updated successfully",
      data: workspace,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteWorkspaceController = async (req, res, next) => {
  try {
    const result = await deleteWorkspace(
      req.user.id,
      req.params.workspaceId
    );

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};