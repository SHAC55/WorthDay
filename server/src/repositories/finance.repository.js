
import prisma from "../config/database.js";

export const createWallet = async (data, tx = prisma) => {
  return tx.financeWallet.create({ data });
};

export const findWalletsByWorkspace = async (workspaceId) => {
  return prisma.financeWallet.findMany({
    where: { workspaceId },
    include: {
      subWallets: {
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });
};

export const findWalletById = async (walletId, workspaceId, tx = prisma) => {
  return tx.financeWallet.findFirst({
    where: {
      id: walletId,
      workspaceId,
    },
    include: {
      subWallets: true,
    },
  });
};

export const updateWalletById = async (
  walletId,
  workspaceId,
  data,
  tx = prisma
) => {
  return tx.financeWallet.updateMany({
    where: {
      id: walletId,
      workspaceId,
    },
    data,
  });
};

export const findWalletTransactions = async (walletId, tx = prisma) => {
  return tx.financeTransaction.findMany({
    where: {
      OR: [
        { walletId },
        { transferFromWalletId: walletId },
        { transferToWalletId: walletId },
      ],
    },
    select: {
      type: true,
      amount: true,
      walletId: true,
      transferFromWalletId: true,
      transferToWalletId: true,
    },
  });
};

export const findWalletByName = async (
  workspaceId,
  name,
  tx = prisma
) => {
  return tx.financeWallet.findFirst({
    where: {
      workspaceId,
      name: {
        equals: name,
        mode: "insensitive",
      },
    },
  });
};


export const findSubWalletsByWalletId = async (walletId, tx = prisma) => {
  return tx.financeSubWallet.findMany({
    where: { walletId },
    orderBy: { createdAt: "asc" },
  });
};

export const findSubWalletById = async (subWalletId, walletId, tx = prisma) => {
  return tx.financeSubWallet.findFirst({
    where: { id: subWalletId, walletId },
  });
};

export const findSubWalletByName = async (walletId, name, tx = prisma) => {
  return tx.financeSubWallet.findFirst({
    where: {
      walletId,
      name: { equals: name, mode: "insensitive" },
    },
  });
};

export const createSubWallet = async (data, tx = prisma) => {
  return tx.financeSubWallet.create({ data });
};

export const updateSubWalletById = async (
  subWalletId,
  walletId,
  data,
  tx = prisma
) => {
  return tx.financeSubWallet.updateMany({
    where: { id: subWalletId, walletId },
    data,
  });
};

export const findSubWalletTransactions = async (subWalletId, tx = prisma) => {
  return tx.financeTransaction.findMany({
    where: { subWalletId },
    select: { type: true, amount: true },
  });
};

export const createSubWalletAllocation = async (data, tx = prisma) => {
  return tx.financeSubWalletAllocation.create({ data });
};

export const findSubWalletAllocationHistory = async (
  subWalletId,
  tx = prisma
) => {
  return tx.financeSubWalletAllocation.findMany({
    where: { subWalletId },
    orderBy: { createdAt: "desc" },
    include: {
      createdBy: {
        select: { id: true, name: true },
      },
    },
  });
};


export const findFinanceCategoryById = async (
  categoryId,
  workspaceId,
  tx = prisma
) => {
  return tx.financeCategory.findFirst({
    where: {
      id: categoryId,
      workspaceId,
    },
  });
};

export const createFinanceTransaction = async (data, tx = prisma) => {
  return tx.financeTransaction.create({
    data,
    include: {
      category: true,
      wallet: true,
      subWallet: true,
      createdBy: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
};


export const findFinanceTransferById = async (
  transactionId,
  workspaceId,
  tx = prisma
) => tx.financeTransaction.findFirst({
  where: {
    id: transactionId,
    workspaceId,
    type: "TRANSFER",
  },
  include: {
    transferFromWallet: true,
    transferToWallet: true,
    createdBy: {
      select: { id: true, name: true },
    },
  },
});

export const findFinanceTransfers = async (
  workspaceId,
  filters = {},
  tx = prisma
) => tx.financeTransaction.findMany({
  where: {
    workspaceId,
    type: "TRANSFER",
    ...(filters.walletId
      ? {
          OR: [
            { transferFromWalletId: filters.walletId },
            { transferToWalletId: filters.walletId },
          ],
        }
      : {}),
  },
  include: {
    transferFromWallet: true,
    transferToWallet: true,
    createdBy: {
      select: { id: true, name: true },
    },
  },
  orderBy: [
    { transactionDate: "desc" },
    { createdAt: "desc" },
  ],
});

// ==========================================
// TRANSACTION HISTORY
// ==========================================

const transactionHistoryInclude = {
  wallet: true,
  subWallet: true,
  category: true,

  transferFromWallet: true,
  transferToWallet: true,

  createdBy: {
    select: {
      id: true,
      name: true,
    },
  },
};

export const findWorkspaceTransactions = async (
  workspaceId,
  filters = {},
  pagination = {},
  tx = prisma
) => {
  const {
    walletId,
    subWalletId,
    categoryId,
    type,
    startDate,
    endDate,
  } = filters;

  const page = pagination.page ?? 1;
  const limit = pagination.limit ?? 20;

  const where = {
    workspaceId,

    ...(type ? { type } : {}),

    ...(subWalletId ? { subWalletId } : {}),

    ...(categoryId ? { categoryId } : {}),

    ...(walletId
      ? {
          OR: [
            { walletId },
            { transferFromWalletId: walletId },
            { transferToWalletId: walletId },
          ],
        }
      : {}),

    ...(startDate || endDate
      ? {
          transactionDate: {
            ...(startDate
              ? { gte: new Date(startDate) }
              : {}),
            ...(endDate
              ? { lte: new Date(endDate) }
              : {}),
          },
        }
      : {}),
  };

  const [transactions, total] = await Promise.all([
    tx.financeTransaction.findMany({
      where,
      include: transactionHistoryInclude,
      orderBy: [
        { transactionDate: "desc" },
        { createdAt: "desc" },
      ],
      skip: Number((page - 1) * limit),
take: Number(limit),
    }),

    tx.financeTransaction.count({ where }),
  ]);

  return {
    transactions,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};

export const findWorkspaceTransactionById = async (
  transactionId,
  workspaceId,
  tx = prisma
) => {
  return tx.financeTransaction.findFirst({
    where: {
      id: transactionId,
      workspaceId,
    },
    include: transactionHistoryInclude,
  });
};


export const findFinanceCategoryByName = async (
  workspaceId,
  name,
  type,
  tx = prisma
) => {
  return tx.financeCategory.findFirst({
    where: {
      workspaceId,
      type,
      name: {
        equals: name,
        mode: "insensitive",
      },
    },
  });
};

export const createFinanceCategory = async (data, tx = prisma) => {
  return tx.financeCategory.create({
    data,
  });
};

export const findFinanceCategoriesByWorkspace = async (
  workspaceId,
  type,
  tx = prisma
) => {
  return tx.financeCategory.findMany({
    where: {
      workspaceId,
      type,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      type: true,
    },
    orderBy: {
      name: "asc",
    },
  });
};

