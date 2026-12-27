
import prisma from "../config/database.js";
import ApiError from "../utils/ApiError.js";

import {
  findWalletById,
  findWalletTransactions,
  findSubWalletsByWalletId,
  findSubWalletById,
  findSubWalletByName,
  createSubWallet,
  updateSubWalletById,
  findSubWalletTransactions,
  createSubWalletAllocation,
  findSubWalletAllocationHistory,
} from "../repositories/finance.repository.js";

// MONEY HELPERS

const toPaise = (value) => {
  const amount = String(value);

  if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
    throw new ApiError(400, "Invalid monetary amount");
  }

  const [rupees, paise = ""] = amount.split(".");

  return BigInt(rupees) * 100n +
    BigInt(paise.padEnd(2, "0"));
};

const fromPaise = (value) => {
  const negative = value < 0n;
  const absolute = negative ? -value : value;

  const rupees = absolute / 100n;
  const paise = absolute % 100n;

  return `${negative ? "-" : ""}${rupees}.${paise
    .toString()
    .padStart(2, "0")}`;
};

const positiveDifference = (value) => value > 0n ? value : 0n;


// BALANCE CALCULATIONS


// Physical wallet balance.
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

// Current sub-wallet balance = net allocation + transactions.
const calculateSubWalletBalance = async (subWallet, tx) => {
  const transactions = await findSubWalletTransactions(
    subWallet.id,
    tx
  );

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

const getWalletBalanceDetails = async (wallet, tx) => {
  const physicalBalance = await calculateWalletBalance(wallet, tx);

  const subWallets = await findSubWalletsByWalletId(
    wallet.id,
    tx
  );

  let totalAllocatedBalance = 0n;

  const formattedSubWallets = await Promise.all(
    subWallets.map(async (subWallet) => {
      const currentBalance = await calculateSubWalletBalance(
        subWallet,
        tx
      );

      totalAllocatedBalance += currentBalance;

      const minimumBalance = toPaise(subWallet.minimumBalance);

      return {
        ...subWallet,
        allocationAmount: subWallet.allocationAmount.toString(),
        minimumBalance: subWallet.minimumBalance.toString(),
        currentBalance: fromPaise(currentBalance),
        availableBalance: fromPaise(
          positiveDifference(currentBalance - minimumBalance)
        ),
        isMinimumBalanceBreached: currentBalance < minimumBalance,
      };
    })
  );

  const globalBalance = physicalBalance - totalAllocatedBalance;
  const globalMinimum = toPaise(wallet.globalMinimumBalance);

  return {
    physicalBalance,
    totalAllocatedBalance,
    globalBalance,
    availableForAllocation: positiveDifference(
      globalBalance - globalMinimum
    ),
    globalMinimum,
    subWallets: formattedSubWallets,
  };
};

// ==========================================
// WALLET LOCK
// ==========================================

// All allocation mutations for a wallet must acquire
// this lock before reading or changing its balances.
const lockWallet = async (tx, walletId) => {
  await tx.$queryRaw`
    SELECT id
    FROM finance_wallets
    WHERE id = ${walletId}
    FOR UPDATE
  `;
};

const getActiveWallet = async (tx, workspaceId, walletId) => {
  const wallet = await findWalletById(
    walletId,
    workspaceId,
    tx
  );

  if (!wallet) {
    throw new ApiError(404, "Wallet not found");
  }

  if (!wallet.isActive) {
    throw new ApiError(400, "Cannot manage sub-wallets in an inactive wallet");
  }

  return wallet;
};

// ==========================================
// CREATE SUB-WALLET
// ==========================================

export const createWorkspaceSubWallet = async (
  userId,
  workspaceId,
  walletId,
  data
) => {
  return prisma.$transaction(
    async (tx) => {
      await lockWallet(tx, walletId);

      const wallet = await getActiveWallet(
        tx,
        workspaceId,
        walletId
      );

      const existing = await findSubWalletByName(
        walletId,
        data.name,
        tx
      );

      if (existing) {
        throw new ApiError(
          409,
          "A sub-wallet with this name already exists"
        );
      }

      const allocation = toPaise(data.allocationAmount);
      const minimum = toPaise(data.minimumBalance ?? "0");

      if (allocation <= 0n) {
        throw new ApiError(
          400,
          "Allocation amount must be greater than zero"
        );
      }

      if (minimum > allocation) {
        throw new ApiError(
          400,
          "Minimum balance cannot exceed the initial allocation"
        );
      }

      const balances = await getWalletBalanceDetails(wallet, tx);

      if (allocation > balances.availableForAllocation) {
        throw new ApiError(
          400,
          `Insufficient unallocated balance. Available: ₹${fromPaise(
            balances.availableForAllocation
          )}`
        );
      }

      const subWallet = await createSubWallet(
        {
          walletId,
          name: data.name.trim(),
          allocationAmount: fromPaise(allocation),
          minimumBalance: fromPaise(minimum),
        },
        tx
      );

      await createSubWalletAllocation(
        {
          subWalletId: subWallet.id,
          createdById: userId,
          changeAmount: fromPaise(allocation),
          note: data.note?.trim() || "Initial allocation",
        },
        tx
      );

      return {
        ...subWallet,
        allocationAmount: subWallet.allocationAmount.toString(),
        minimumBalance: subWallet.minimumBalance.toString(),
        currentBalance: fromPaise(allocation),
        availableBalance: fromPaise(allocation - minimum),
      };
    },
    {
      isolationLevel: "Serializable",
    }
  );
};

// ==========================================
// GET SUB-WALLETS
// ==========================================

export const getWorkspaceSubWallets = async (
  userId,
  workspaceId,
  walletId
) => {
  const wallet = await findWalletById(walletId, workspaceId);

  if (!wallet) {
    throw new ApiError(404, "Wallet not found");
  }

  const balances = await getWalletBalanceDetails(wallet, prisma);

  return {
    walletId,
    walletName: wallet.name,
    physicalBalance: fromPaise(balances.physicalBalance),
    totalAllocatedBalance: fromPaise(
      balances.totalAllocatedBalance
    ),
    globalBalance: fromPaise(balances.globalBalance),
    globalMinimumBalance: wallet.globalMinimumBalance.toString(),
    availableForAllocation: fromPaise(
      balances.availableForAllocation
    ),
    subWallets: balances.subWallets,
  };
};

// ==========================================
// GET SUB-WALLET DETAILS
// ==========================================

export const getWorkspaceSubWalletDetails = async (
  userId,
  workspaceId,
  walletId,
  subWalletId
) => {
  const wallet = await findWalletById(walletId, workspaceId);

  if (!wallet) {
    throw new ApiError(404, "Wallet not found");
  }

  const subWallet = await findSubWalletById(
    subWalletId,
    walletId
  );

  if (!subWallet) {
    throw new ApiError(404, "Sub-wallet not found");
  }

  const currentBalance = await calculateSubWalletBalance(
    subWallet,
    prisma
  );

  const minimumBalance = toPaise(subWallet.minimumBalance);

  const history = await findSubWalletAllocationHistory(
    subWalletId
  );

  return {
    ...subWallet,
    allocationAmount: subWallet.allocationAmount.toString(),
    minimumBalance: subWallet.minimumBalance.toString(),
    currentBalance: fromPaise(currentBalance),
    availableBalance: fromPaise(
      positiveDifference(currentBalance - minimumBalance)
    ),
    isMinimumBalanceBreached: currentBalance < minimumBalance,
    allocationHistory: history.map((item) => ({
      ...item,
      changeAmount: item.changeAmount.toString(),
    })),
  };
};

// ==========================================
// UPDATE SUB-WALLET
// ==========================================

export const updateWorkspaceSubWallet = async (
  userId,
  workspaceId,
  walletId,
  subWalletId,
  data
) => {
  return prisma.$transaction(
    async (tx) => {
      await lockWallet(tx, walletId);

      const wallet = await getActiveWallet(
        tx,
        workspaceId,
        walletId
      );

      const subWallet = await findSubWalletById(
        subWalletId,
        walletId,
        tx
      );

      if (!subWallet) {
        throw new ApiError(404, "Sub-wallet not found");
      }

      if (!subWallet.isActive) {
        throw new ApiError(
          400,
          "Cannot update an inactive sub-wallet"
        );
      }

      const updateData = {};

      if (data.name !== undefined) {
        const existing = await findSubWalletByName(
          walletId,
          data.name,
          tx
        );

        if (existing && existing.id !== subWalletId) {
          throw new ApiError(
            409,
            "A sub-wallet with this name already exists"
          );
        }

        updateData.name = data.name.trim();
      }

      const oldAllocation = toPaise(
        subWallet.allocationAmount
      );

      const newAllocation =
        data.allocationAmount !== undefined
          ? toPaise(data.allocationAmount)
          : oldAllocation;

      const allocationChange = newAllocation - oldAllocation;

      const currentBalance = await calculateSubWalletBalance(
        subWallet,
        tx
      );

      const newCurrentBalance = currentBalance + allocationChange;

      const newMinimum =
        data.minimumBalance !== undefined
          ? toPaise(data.minimumBalance)
          : toPaise(subWallet.minimumBalance);

      if (newAllocation < 0n) {
        throw new ApiError(
          400,
          "Allocation cannot be negative"
        );
      }

      if (newCurrentBalance < newMinimum) {
        throw new ApiError(
          400,
          "This change would reduce the sub-wallet below its minimum balance"
        );
      }

      if (newMinimum > newCurrentBalance) {
        throw new ApiError(
          400,
          "Minimum balance cannot exceed current sub-wallet balance"
        );
      }

      if (allocationChange > 0n) {
        const balances = await getWalletBalanceDetails(
          wallet,
          tx
        );

        if (allocationChange > balances.availableForAllocation) {
          throw new ApiError(
            400,
            `Insufficient unallocated balance. Available: ₹${fromPaise(
              balances.availableForAllocation
            )}`
          );
        }
      }

      if (allocationChange !== 0n) {
        updateData.allocationAmount = fromPaise(newAllocation);
      }

      if (data.minimumBalance !== undefined) {
        updateData.minimumBalance = fromPaise(newMinimum);
      }

      if (Object.keys(updateData).length > 0) {
        await updateSubWalletById(
          subWalletId,
          walletId,
          updateData,
          tx
        );
      }

      if (allocationChange !== 0n) {
        await createSubWalletAllocation(
          {
            subWalletId,
            createdById: userId,
            changeAmount: fromPaise(allocationChange),
            note:
              data.note?.trim() ||
              (allocationChange > 0n
                ? "Allocation increased"
                : "Allocation decreased"),
          },
          tx
        );
      }

      const updated = await findSubWalletById(
        subWalletId,
        walletId,
        tx
      );

      return {
        ...updated,
        allocationAmount: updated.allocationAmount.toString(),
        minimumBalance: updated.minimumBalance.toString(),
        currentBalance: fromPaise(newCurrentBalance),
        availableBalance: fromPaise(
          positiveDifference(newCurrentBalance - newMinimum)
        ),
      };
    },
    {
      isolationLevel: "Serializable",
    }
  );
};

// ==========================================
// DEACTIVATE SUB-WALLET
// ==========================================

export const deactivateWorkspaceSubWallet = async (
  userId,
  workspaceId,
  walletId,
  subWalletId
) => {
  return prisma.$transaction(
    async (tx) => {
      await lockWallet(tx, walletId);

      await getActiveWallet(tx, workspaceId, walletId);

      const subWallet = await findSubWalletById(
        subWalletId,
        walletId,
        tx
      );

      if (!subWallet) {
        throw new ApiError(404, "Sub-wallet not found");
      }

      if (!subWallet.isActive) {
        throw new ApiError(
          400,
          "Sub-wallet is already inactive"
        );
      }

      const currentBalance = await calculateSubWalletBalance(
        subWallet,
        tx
      );

      if (currentBalance !== 0n) {
        throw new ApiError(
          400,
          "A sub-wallet must have a zero balance before deactivation. Release or spend its remaining balance first."
        );
      }

      await updateSubWalletById(
        subWalletId,
        walletId,
        { isActive: false },
        tx
      );

      return {
        message: "Sub-wallet deactivated successfully",
      };
    },
    {
      isolationLevel: "Serializable",
    }
  );
};
