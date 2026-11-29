
import prisma from "../config/database.js";

export const findUserPlan = async (userId) => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      plan: true,
      proExpiresAt: true,
    },
  });
};

export const countOwnedWorkspaces = async (userId) => {
  return prisma.workspace.count({
    where: {
      creatorId: userId,
    },
  });
};

export const createWorkspaceWithOwner = async ({
  userId,
  name,
  type,
  currency,
}) => {
  return prisma.$transaction(async (tx) => {
    const workspace = await tx.workspace.create({
      data: {
        name,
        type,
        currency,
        creatorId: userId,
      },
    });

    await tx.workspaceMember.create({
      data: {
        userId,
        workspaceId: workspace.id,
        role: "OWNER",
      },
    });

    return workspace;
  });
};

export const findUserWorkspaces = async (userId) => {
  const memberships = await prisma.workspaceMember.findMany({
    where: {
      userId,
    },
    include: {
      workspace: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return memberships.map((membership) => ({
    ...membership.workspace,
    role: membership.role,
    joinedAt: membership.createdAt,
  }));
};

export const findWorkspaceById = async (workspaceId) => {
  return prisma.workspace.findUnique({
    where: {
      id: workspaceId,
    },
  });
};

export const findWorkspaceMembership = async (userId, workspaceId) => {
  return prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: {
        userId,
        workspaceId,
      },
    },
    select: {
      role: true,
    },
  });
};


export const updateWorkspaceById = async (workspaceId, data) => {
  return prisma.workspace.update({
    where: {
      id: workspaceId,
    },
    data,
  });
};

export const deleteWorkspaceById = async (workspaceId) => {
  return prisma.workspace.delete({
    where: {
      id: workspaceId,
    },
  });
};