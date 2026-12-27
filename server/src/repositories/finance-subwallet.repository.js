
// ==========================================
// SUB-WALLET REPOSITORY
// ==========================================

export const findSubWalletsByWalletId = async (walletId, tx = prisma) => {
  return tx.financeSubWallet.findMany({
    where: { walletId },
    orderBy: { createdAt: "asc" },
  });
};

export const findSubWalletById = async (subWalletId, walletId, tx = prisma) => {
  return tx.financeSubWallet.findFirst({
    where: {
      id: subWalletId,
      walletId,
    },
  });
};

export const findSubWalletByName = async (walletId, name, tx = prisma) => {
  return tx.financeSubWallet.findFirst({
    where: {
      walletId,
      name: {
        equals: name,
        mode: "insensitive",
      },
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
    where: {
      id: subWalletId,
      walletId,
    },
    data,
  });
};

export const findSubWalletTransactions = async (
  subWalletId,
  tx = prisma
) => {
  return tx.financeTransaction.findMany({
    where: { subWalletId },
    select: {
      type: true,
      amount: true,
    },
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
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
};
