
import prisma from "../config/database.js";
import ApiError from "../utils/ApiError.js";

import {
  createWallet,
  findWalletsByWorkspace,
  findWalletById,
  updateWalletById,
  findWalletTransactions,
  findWalletByName,
  findSubWalletsByWalletId,
  findSubWalletTransactions,
  createFinanceTransaction,
  findFinanceTransfers,
  findFinanceTransferById,
} from "../repositories/finance.repository.js";

// ==========================================
// MONEY HELPERS
// ==========================================

const toPaise = (value) => {
  const amount = String(value);

  if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
    throw new ApiError(400, "Invalid monetary amount");
  }

  const [rupees, paise = ""] = amount.split(".");

  return (
    BigInt(rupees) * 100n +
    BigInt(paise.padEnd(2, "0"))
  );
};

const fromPaise = (value) => {
  const negative = value < 0n;
  const absolute = negative ? -value : value;

  return `${negative ? "-" : ""}${absolute / 100n}.${(
    absolute % 100n
  )
    .toString()
    .padStart(2, "0")}`;
};

// ==========================================
// WALLET BALANCE CALCULATION
// ==========================================

const calculateWalletBalance = async (
  wallet,
  tx = prisma
) => {
  const transactions = await findWalletTransactions(
    wallet.id,
    tx
  );

  let balance = toPaise(wallet.openingBalance);

  for (const transaction of transactions) {
    const amount = toPaise(transaction.amount);

    if (
      transaction.type === "INCOME" &&
      transaction.walletId === wallet.id
    ) {
      balance += amount;
    }

    if (
      transaction.type === "EXPENSE" &&
      transaction.walletId === wallet.id
    ) {
      balance -= amount;
    }

    if (transaction.type === "TRANSFER") {
      if (transaction.transferFromWalletId === wallet.id) {
        balance -= amount;
      }

      if (transaction.transferToWalletId === wallet.id) {
        balance += amount;
      }
    }
  }

  return balance;
};

// ==========================================
// FORMAT WALLET RESPONSE
// ==========================================

const formatWallet = async (wallet, tx = prisma) => {
  const balance = await calculateWalletBalance(wallet, tx);

  const minimumBalance = toPaise(wallet.minimumBalance);

  const globalMinimumBalance = toPaise(
    wallet.globalMinimumBalance
  );

  const availableBalance = balance - minimumBalance;

  return {
    ...wallet,
    openingBalance: wallet.openingBalance.toString(),
    minimumBalance: wallet.minimumBalance.toString(),
    globalMinimumBalance:
      wallet.globalMinimumBalance.toString(),

    currentBalance: fromPaise(balance),

    availableBalance: fromPaise(
      availableBalance > 0n ? availableBalance : 0n
    ),

    isMinimumBalanceBreached: balance < minimumBalance,

    globalMinimumBalanceConfigured:
      globalMinimumBalance > 0n,
  };
};

// ==========================================
// CREATE WALLET
// ==========================================

export const createWorkspaceWallet = async (
  userId,
  workspaceId,
  data
) => {
  const existingWallet = await findWalletByName(
    workspaceId,
    data.name
  );

  if (existingWallet) {
    throw new ApiError(
      409,
      "A wallet with this name already exists"
    );
  }

  const openingBalance = toPaise(
    data.openingBalance ?? "0"
  );

  const minimumBalance = toPaise(
    data.minimumBalance ?? "0"
  );

  const globalMinimumBalance = toPaise(
    data.globalMinimumBalance ?? "0"
  );

  if (minimumBalance > openingBalance) {
    throw new ApiError(
      400,
      "Minimum balance cannot exceed opening balance"
    );
  }

  if (globalMinimumBalance > openingBalance) {
    throw new ApiError(
      400,
      "Global minimum balance cannot exceed opening balance"
    );
  }

  const wallet = await createWallet({
    workspaceId,
    name: data.name.trim(),
    type: data.type,
    openingBalance: fromPaise(openingBalance),
    minimumBalance: fromPaise(minimumBalance),
    globalMinimumBalance: fromPaise(
      globalMinimumBalance
    ),
  });

  return formatWallet(wallet);
};

// ==========================================
// GET ALL WORKSPACE WALLETS
// ==========================================

export const getWorkspaceWallets = async (
  userId,
  workspaceId
) => {
  const wallets = await findWalletsByWorkspace(
    workspaceId
  );

  return Promise.all(
    wallets.map((wallet) => formatWallet(wallet))
  );
};

// ==========================================
// GET WALLET DETAILS
// ==========================================

export const getWorkspaceWalletDetails = async (
  userId,
  workspaceId,
  walletId
) => {
  const wallet = await findWalletById(
    walletId,
    workspaceId
  );

  if (!wallet) {
    throw new ApiError(404, "Wallet not found");
  }

  return formatWallet(wallet);
};

// ==========================================
// UPDATE WALLET
// ==========================================

export const updateWorkspaceWallet = async (
  userId,
  workspaceId,
  walletId,
  data
) => {
  const wallet = await findWalletById(
    walletId,
    workspaceId
  );

  if (!wallet) {
    throw new ApiError(404, "Wallet not found");
  }

  const updateData = {};

  if (data.name !== undefined) {
    const existingWallet = await findWalletByName(
      workspaceId,
      data.name
    );

    if (existingWallet && existingWallet.id !== walletId) {
      throw new ApiError(
        409,
        "A wallet with this name already exists"
      );
    }

    updateData.name = data.name.trim();
  }

  if (data.type !== undefined) {
    updateData.type = data.type;
  }

  const currentBalance = await calculateWalletBalance(
    wallet
  );

  const minimumBalance =
    data.minimumBalance !== undefined
      ? toPaise(data.minimumBalance)
      : toPaise(wallet.minimumBalance);

  const globalMinimumBalance =
    data.globalMinimumBalance !== undefined
      ? toPaise(data.globalMinimumBalance)
      : toPaise(wallet.globalMinimumBalance);

  if (minimumBalance > currentBalance) {
    throw new ApiError(
      400,
      "Minimum balance cannot exceed current wallet balance"
    );
  }

  const allocatedAmount = wallet.subWallets.reduce(
    (total, subWallet) =>
      total + toPaise(subWallet.allocationAmount),
    0n
  );

  const globalBalance = currentBalance - allocatedAmount;

  if (globalMinimumBalance > globalBalance) {
    throw new ApiError(
      400,
      "Global minimum balance cannot exceed unallocated balance"
    );
  }

  if (data.minimumBalance !== undefined) {
    updateData.minimumBalance = fromPaise(
      minimumBalance
    );
  }

  if (data.globalMinimumBalance !== undefined) {
    updateData.globalMinimumBalance = fromPaise(
      globalMinimumBalance
    );
  }

  if (data.isActive !== undefined) {
    updateData.isActive = data.isActive;
  }

  if (Object.keys(updateData).length === 0) {
    throw new ApiError(
      400,
      "No valid fields provided"
    );
  }

  await updateWalletById(
    walletId,
    workspaceId,
    updateData
  );

  const updatedWallet = await findWalletById(
    walletId,
    workspaceId
  );

  return formatWallet(updatedWallet);
};

// ==========================================
// DEACTIVATE WALLET
// ==========================================

export const deactivateWorkspaceWallet = async (
  userId,
  workspaceId,
  walletId
) => {
  const wallet = await findWalletById(
    walletId,
    workspaceId
  );

  if (!wallet) {
    throw new ApiError(404, "Wallet not found");
  }

  if (!wallet.isActive) {
    throw new ApiError(
      400,
      "Wallet is already inactive"
    );
  }

  await updateWalletById(
    walletId,
    workspaceId,
    {
      isActive: false,
    }
  );

  return {
    message: "Wallet deactivated successfully",
  };
};

// ==========================================
// TRANSFER BALANCE HELPERS
// ==========================================

const calculateTransferSubWalletBalance = async (
  subWallet,
  tx
) => {
  const transactions = await findSubWalletTransactions(
    subWallet.id,
    tx
  );

  let balance = toPaise(
    subWallet.allocationAmount
  );

  for (const transaction of transactions) {
    const amount = toPaise(transaction.amount);

    if (transaction.type === "INCOME") {
      balance += amount;
    }

    if (transaction.type === "EXPENSE") {
      balance -= amount;
    }
  }

  return balance;
};

const calculateTransferGlobalBalance = async (
  wallet,
  physicalBalance,
  tx
) => {
  const subWallets = await findSubWalletsByWalletId(
    wallet.id,
    tx
  );

  let allocatedBalance = 0n;

  for (const subWallet of subWallets) {
    allocatedBalance +=
      await calculateTransferSubWalletBalance(
        subWallet,
        tx
      );
  }

  return {
    allocatedBalance,
    globalBalance: physicalBalance - allocatedBalance,
  };
};

// ==========================================
// TRANSFER VALIDATION HELPERS
// ==========================================

const lockTransferWallets = async (
  tx,
  walletIds
) => {
  const uniqueIds = [...new Set(walletIds)].sort();

  for (const walletId of uniqueIds) {
    await tx.$queryRaw`
      SELECT id
      FROM finance_wallets
      WHERE id = ${walletId}
      FOR UPDATE
    `;
  }
};

const getActiveTransferWallet = async (
  tx,
  workspaceId,
  walletId
) => {
  const wallet = await findWalletById(
    walletId,
    workspaceId,
    tx
  );

  if (!wallet) {
    throw new ApiError(404, "Wallet not found");
  }

  if (!wallet.isActive) {
    throw new ApiError(
      400,
      "This wallet is inactive"
    );
  }

  return wallet;
};

const validateTransferAmount = (value) => {
  const amount = toPaise(value);

  if (amount <= 0n) {
    throw new ApiError(
      400,
      "Transfer amount must be greater than zero"
    );
  }

  return amount;
};

const validateTransferSourceBalance = async (
  wallet,
  amount,
  tx
) => {
  const physicalBalance = await calculateWalletBalance(
    wallet,
    tx
  );

  const projectedPhysicalBalance =
    physicalBalance - amount;

  if (
    projectedPhysicalBalance <
    toPaise(wallet.minimumBalance)
  ) {
    throw new ApiError(
      400,
      "Transfer would reduce the wallet below its minimum balance"
    );
  }

  const globalDetails =
    await calculateTransferGlobalBalance(
      wallet,
      physicalBalance,
      tx
    );

  const projectedGlobalBalance =
    globalDetails.globalBalance - amount;

  if (
    projectedGlobalBalance <
    toPaise(wallet.globalMinimumBalance)
  ) {
    throw new ApiError(
      400,
      "Transfer would reduce the global balance below its minimum balance"
    );
  }
};

// ==========================================
// CREATE TRANSFER RECORD
// ==========================================

const createTransferRecord = async (
  userId,
  workspaceId,
  amount,
  data,
  tx
) => {
  return createFinanceTransaction(
    {
      workspaceId,
      walletId: null,
      subWalletId: null,
      categoryId: null,
      createdById: userId,
      type: "TRANSFER",
      amount: fromPaise(amount),

      transferFromWalletId:
        data.transferFromWalletId ?? null,

      transferToWalletId:
        data.transferToWalletId ?? null,

      counterpartyName:
        data.counterpartyName?.trim() || null,

      note: data.note?.trim() || null,

      transactionDate: data.transactionDate
        ? new Date(data.transactionDate)
        : new Date(),
    },
    tx
  );
};

// ==========================================
// INTERNAL WALLET TRANSFER
// ==========================================

export const createInternalTransfer = async (
  userId,
  workspaceId,
  sourceWalletId,
  data
) => {
  const amount = validateTransferAmount(
    data.amount
  );

  if (!data.destinationWalletId) {
    throw new ApiError(
      400,
      "Destination wallet is required"
    );
  }

  if (sourceWalletId === data.destinationWalletId) {
    throw new ApiError(
      400,
      "Source and destination wallets cannot be the same"
    );
  }

  return prisma.$transaction(
    async (tx) => {
      await lockTransferWallets(tx, [
        sourceWalletId,
        data.destinationWalletId,
      ]);

      const sourceWallet =
        await getActiveTransferWallet(
          tx,
          workspaceId,
          sourceWalletId
        );

      await getActiveTransferWallet(
        tx,
        workspaceId,
        data.destinationWalletId
      );

      await validateTransferSourceBalance(
        sourceWallet,
        amount,
        tx
      );

      const transaction = await createTransferRecord(
        userId,
        workspaceId,
        amount,
        {
          transferFromWalletId: sourceWalletId,
          transferToWalletId: data.destinationWalletId,
          note: data.note,
          transactionDate: data.transactionDate,
        },
        tx
      );

      return { transaction };
    },
    {
      isolationLevel: "Serializable",
    }
  );
};

// ==========================================
// RECEIVE EXTERNAL MONEY
// ==========================================

export const receiveExternalTransfer = async (
  userId,
  workspaceId,
  walletId,
  data
) => {
  const amount = validateTransferAmount(
    data.amount
  );

  if (!data.counterpartyName?.trim()) {
    throw new ApiError(
      400,
      "Counterparty name is required"
    );
  }

  return prisma.$transaction(
    async (tx) => {
      await lockTransferWallets(tx, [walletId]);

      await getActiveTransferWallet(
        tx,
        workspaceId,
        walletId
      );

      const transaction = await createTransferRecord(
        userId,
        workspaceId,
        amount,
        {
          transferToWalletId: walletId,
          counterpartyName: data.counterpartyName,
          note: data.note,
          transactionDate: data.transactionDate,
        },
        tx
      );

      return { transaction };
    },
    {
      isolationLevel: "Serializable",
    }
  );
};

// ==========================================
// RETURN EXTERNAL MONEY
// ==========================================

export const returnExternalTransfer = async (
  userId,
  workspaceId,
  walletId,
  data
) => {
  const amount = validateTransferAmount(
    data.amount
  );

  if (!data.counterpartyName?.trim()) {
    throw new ApiError(
      400,
      "Counterparty name is required"
    );
  }

  return prisma.$transaction(
    async (tx) => {
      await lockTransferWallets(tx, [walletId]);

      const wallet = await getActiveTransferWallet(
        tx,
        workspaceId,
        walletId
      );

      await validateTransferSourceBalance(
        wallet,
        amount,
        tx
      );

      const transaction = await createTransferRecord(
        userId,
        workspaceId,
        amount,
        {
          transferFromWalletId: walletId,
          counterpartyName: data.counterpartyName,
          note: data.note,
          transactionDate: data.transactionDate,
        },
        tx
      );

      return { transaction };
    },
    {
      isolationLevel: "Serializable",
    }
  );
};

// ==========================================
// GET WORKSPACE TRANSFERS
// ==========================================

export const getWorkspaceTransfers = async (
  workspaceId,
  filters = {}
) => {
  return findFinanceTransfers(
    workspaceId,
    {
      walletId: filters.walletId,
    }
  );
};

// ==========================================
// GET TRANSFER DETAILS
// ==========================================

export const getWorkspaceTransferDetails = async (
  workspaceId,
  transactionId
) => {
  const transfer = await findFinanceTransferById(
    transactionId,
    workspaceId
  );

  if (!transfer) {
    throw new ApiError(
      404,
      "Transfer not found"
    );
  }

  return transfer;
};
