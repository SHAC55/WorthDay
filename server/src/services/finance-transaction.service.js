import prisma from "../config/database.js";
import ApiError from "../utils/ApiError.js";

import {
  findWalletById,
  findWalletTransactions,
  findSubWalletsByWalletId,
  findSubWalletById,
  findSubWalletTransactions,
  findFinanceCategoryById,
  createFinanceTransaction,
  findWorkspaceTransactions,
  findWorkspaceTransactionById,
  findFinanceCategoryByName,
createFinanceCategory,
findFinanceCategoriesByWorkspace,
} from "../repositories/finance.repository.js";

// ==========================================
// MONEY HELPERS
// ==========================================

const toPaise = (value) => {
  const amount = String(value);

  if (!/^\d{1,12}(\.\d{1,2})?$/.test(amount)) {
    throw new ApiError(400, "Invalid monetary amount");
  }

  const [rupees, paise = ""] = amount.split(".");

  return BigInt(rupees) * 100n + BigInt(paise.padEnd(2, "0"));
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
// BALANCE CALCULATIONS
// ==========================================

const calculateWalletBalance = async (wallet, tx) => {
  const transactions = await findWalletTransactions(wallet.id, tx);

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

const calculateSubWalletBalance = async (subWallet, tx) => {
  const transactions = await findSubWalletTransactions(subWallet.id, tx);

  let balance = toPaise(subWallet.allocationAmount);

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

const calculateGlobalBalance = async (wallet, physicalBalance, tx) => {
  const subWallets = await findSubWalletsByWalletId(wallet.id, tx);

  let allocatedBalance = 0n;

  for (const subWallet of subWallets) {
    allocatedBalance += await calculateSubWalletBalance(subWallet, tx);
  }

  return {
    allocatedBalance,
    globalBalance: physicalBalance - allocatedBalance,
  };
};

// ==========================================
// WALLET VALIDATION AND LOCK
// ==========================================

const lockWallet = async (tx, walletId) => {
  await tx.$queryRaw`
    SELECT id
    FROM finance_wallets
    WHERE id = ${walletId}
    FOR UPDATE
  `;
};

const getActiveWallet = async (tx, workspaceId, walletId) => {
  const wallet = await findWalletById(walletId, workspaceId, tx);

  if (!wallet) {
    throw new ApiError(404, "Wallet not found");
  }

  if (!wallet.isActive) {
    throw new ApiError(400, "This wallet is inactive");
  }

  return wallet;
};

// ==========================================
// CREATE INCOME / EXPENSE
// ==========================================

export const createFinanceTransactionEntry = async (
  userId,
  workspaceId,
  walletId,
  type,
  data
) => {
  if (!["INCOME", "EXPENSE"].includes(type)) {
    throw new ApiError(400, "Invalid transaction type");
  }

  const amount = toPaise(data.amount);

  if (amount <= 0n) {
    throw new ApiError(
      400,
      "Transaction amount must be greater than zero"
    );
  }

  return prisma.$transaction(
    async (tx) => {
      // Lock the physical wallet to serialize balance mutations.
      await lockWallet(tx, walletId);

      const wallet = await getActiveWallet(
        tx,
        workspaceId,
        walletId
      );

      // Validate optional category.
      if (data.categoryId) {
        const category = await findFinanceCategoryById(
          data.categoryId,
          workspaceId,
          tx
        );

        if (!category) {
          throw new ApiError(404, "Category not found");
        }

        if (category.type !== type) {
          throw new ApiError(
            400,
            `Select a ${type.toLowerCase()} category`
          );
        }
      }

      // Validate optional sub-wallet.
      let subWallet = null;

      if (data.subWalletId) {
        subWallet = await findSubWalletById(
          data.subWalletId,
          walletId,
          tx
        );

        if (!subWallet) {
          throw new ApiError(
            404,
            "Sub-wallet does not belong to this wallet"
          );
        }

        if (!subWallet.isActive) {
          throw new ApiError(
            400,
            "Selected sub-wallet is inactive"
          );
        }
      }

      // Calculate balances before the transaction.
      const physicalBalance = await calculateWalletBalance(
        wallet,
        tx
      );

      const projectedPhysicalBalance =
        type === "INCOME"
          ? physicalBalance + amount
          : physicalBalance - amount;

      // Physical wallet minimum applies to expenses only.
      if (type === "EXPENSE") {
        const physicalMinimum = toPaise(wallet.minimumBalance);

        if (projectedPhysicalBalance < physicalMinimum) {
          throw new ApiError(
            400,
            "Transaction would reduce the main wallet below its minimum balance"
          );
        }
      }

      let selectedBalance;

      if (subWallet) {
        selectedBalance = await calculateSubWalletBalance(
          subWallet,
          tx
        );
      } else {
        const globalDetails = await calculateGlobalBalance(
          wallet,
          physicalBalance,
          tx
        );

        selectedBalance = globalDetails.globalBalance;
      }

      const projectedSelectedBalance =
        type === "INCOME"
          ? selectedBalance + amount
          : selectedBalance - amount;

      // Selected sub-wallet/global minimum applies to expenses only.
      if (type === "EXPENSE") {
        const selectedMinimum = subWallet
          ? toPaise(subWallet.minimumBalance)
          : toPaise(wallet.globalMinimumBalance);

        if (projectedSelectedBalance < selectedMinimum) {
          throw new ApiError(
            400,
            subWallet
              ? "Expense would reduce the sub-wallet below its minimum balance"
              : "Expense would reduce the global balance below its minimum balance"
          );
        }
      }

      // Create transaction.
      const transaction = await createFinanceTransaction(
        {
          workspaceId,
          walletId,
          subWalletId: subWallet?.id ?? null,
          categoryId: data.categoryId ?? null,
          createdById: userId,
          type,
          amount: fromPaise(amount),
          note: data.note?.trim() || null,
          transactionDate: data.transactionDate
            ? new Date(data.transactionDate)
            : new Date(),
        },
        tx
      );

      // Return updated balance snapshot.
      const updatedPhysicalBalance = await calculateWalletBalance(
        wallet,
        tx
      );

      const updatedGlobalDetails = await calculateGlobalBalance(
        wallet,
        updatedPhysicalBalance,
        tx
      );

      const updatedSubWalletBalance = subWallet
        ? await calculateSubWalletBalance(subWallet, tx)
        : null;

      return {
        transaction,
        balances: {
          physicalBalance: fromPaise(updatedPhysicalBalance),
          globalBalance: fromPaise(
            updatedGlobalDetails.globalBalance
          ),
          totalAllocatedBalance: fromPaise(
            updatedGlobalDetails.allocatedBalance
          ),
          selectedBalance: fromPaise(
            subWallet
              ? updatedSubWalletBalance
              : updatedGlobalDetails.globalBalance
          ),
        },
      };
    },
    {
      isolationLevel: "Serializable",
    }
  );
};

// ==========================================
// UNIFIED INCOME / EXPENSE SERVICE
// ==========================================

export const createWorkspaceTransaction = async (
  userId,
  workspaceId,
  data
) => {
  return createFinanceTransactionEntry(
    userId,
    workspaceId,
    data.walletId,
    data.type,
    data
  );
};

// ==========================================
// GET WORKSPACE TRANSACTION HISTORY
// ==========================================

export const getWorkspaceTransactions = async (
  workspaceId,
  filters = {},
  pagination = {}
) => {
  return findWorkspaceTransactions(
    workspaceId,
    filters,
    pagination
  );
};

// ==========================================
// GET TRANSACTION DETAILS
// ==========================================

export const getWorkspaceTransactionDetails = async (
  workspaceId,
  transactionId
) => {
  const transaction = await findWorkspaceTransactionById(
    transactionId,
    workspaceId
  );

  if (!transaction) {
    throw new ApiError(404, "Transaction not found");
  }

  return transaction;
};

// ==========================================
// FINANCE CATEGORY SERVICES
// ==========================================

export const createWorkspaceCategory = async (workspaceId, data) => {
  const name = data.name.trim();
  const type = data.type;

  const existingCategory = await findFinanceCategoryByName(
    workspaceId,
    name,
    type
  );

  if (existingCategory) {
    throw new ApiError(
      409,
      "A category with this name already exists for this transaction type"
    );
  }

  try {
    return await createFinanceCategory({
      workspaceId,
      name,
      type,
    });
  } catch (error) {
    // Handle a database unique-constraint violation if applicable.
    if (error.code === "P2002") {
      throw new ApiError(
        409,
        "A category with this name already exists for this transaction type"
      );
    }

    throw error;
  }
};

export const getWorkspaceCategories = async (workspaceId, type) => {
  return findFinanceCategoriesByWorkspace(workspaceId, type);
};