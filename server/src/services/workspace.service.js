import ApiError from "../utils/ApiError.js";

import {
  findUserPlan,
  countOwnedWorkspaces,
  createWorkspaceWithOwner,
  findUserWorkspaces,
  findWorkspaceById,
  updateWorkspaceById,
  findWorkspaceMembership,
  deleteWorkspaceById,
} from "../repositories/workspace.repository.js";

const hasActiveProPlan = (user) => {
  if (user.plan !== "PRO") {
    return false;
  }

  // No expiry means manually assigned or lifetime Pro.
  if (!user.proExpiresAt) {
    return true;
  }

  return new Date(user.proExpiresAt) > new Date();
};

export const createWorkspace = async (userId, workspaceData) => {
  const user = await findUserPlan(userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const isPro = hasActiveProPlan(user);

  if (!isPro) {
    const workspaceCount = await countOwnedWorkspaces(userId);

    if (workspaceCount >= 1) {
      throw new ApiError(
        403,
        "Free plan allows only one workspace. Upgrade to Pro to create more.",
      );
    }
  }

  return createWorkspaceWithOwner({
    userId,
    name: workspaceData.name,
    type: workspaceData.type,
    currency: workspaceData.currency,
  });
};

export const getUserWorkspaces = async (userId) => {
  return findUserWorkspaces(userId);
};

export const getWorkspaceDetails = async (userId, workspaceId) => {
  const workspace = await findWorkspaceById(workspaceId);

  if (!workspace) {
    throw new ApiError(404, "Workspace not found");
  }

  const membership = await findWorkspaceMembership(userId, workspaceId);

  if (!membership) {
    throw new ApiError(403, "You do not have access to this workspace");
  }

  return {
    ...workspace,
    role: membership.role,
  };
};



export const updateWorkspace = async (
  userId,
  workspaceId,
  workspaceData
) => {
  const workspace = await findWorkspaceById(workspaceId);

  if (!workspace) {
    throw new ApiError(404, "Workspace not found");
  }

  const membership = await findWorkspaceMembership(
    userId,
    workspaceId
  );

  if (!membership) {
    throw new ApiError(
      403,
      "You do not have access to this workspace"
    );
  }

  if (membership.role !== "OWNER") {
    throw new ApiError(
      403,
      "Only workspace owners can update workspace settings"
    );
  }

  return updateWorkspaceById(workspaceId, workspaceData);
};

export const deleteWorkspace = async (userId, workspaceId) => {
  const workspace = await findWorkspaceById(workspaceId);

  if (!workspace) {
    throw new ApiError(404, "Workspace not found");
  }

  const membership = await findWorkspaceMembership(
    userId,
    workspaceId
  );

  if (!membership) {
    throw new ApiError(
      403,
      "You do not have access to this workspace"
    );
  }

  if (membership.role !== "OWNER") {
    throw new ApiError(
      403,
      "Only workspace owners can delete a workspace"
    );
  }

  const user = await findUserPlan(userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const isPro = hasActiveProPlan(user);

  if (!isPro) {
    const workspaceCount = await countOwnedWorkspaces(userId);

    if (workspaceCount <= 1) {
      throw new ApiError(
        403,
        "You cannot delete your last workspace on the Free plan"
      );
    }
  }

  await deleteWorkspaceById(workspaceId);

  return {
    message: "Workspace deleted successfully",
  };
};
