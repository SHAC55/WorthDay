
import { z } from "zod";

// ==========================================
// COMMON VALIDATORS
// ==========================================

const walletTypes = z.enum(["BANK", "CASH", "OTHER"]);

const moneySchema = z
  .string()
  .regex(
    /^\d+(\.\d{1,2})?$/,
    "Amount must be a valid non-negative amount with up to 2 decimal places"
  );

const positiveMoneySchema = moneySchema.refine((value) => {
  const [rupees, paise = ""] = value.split(".");

  const amount =
    BigInt(rupees) * 100n +
    BigInt(paise.padEnd(2, "0"));

  return amount > 0n;
}, "Amount must be greater than zero");

const workspaceParams = z.object({
  workspaceId: z.string().min(1, "Workspace ID is required"),
});

const walletParams = z.object({
  workspaceId: z.string().min(1, "Workspace ID is required"),
  walletId: z.string().min(1, "Wallet ID is required"),
});

// ==========================================
// WALLET VALIDATORS
// ==========================================

const createWalletBody = z.object({
  name: z.string().trim().min(1).max(80),
  type: walletTypes,
  openingBalance: moneySchema.optional().default("0"),
  minimumBalance: moneySchema.optional().default("0"),
  globalMinimumBalance: moneySchema.optional().default("0"),
});

const updateWalletBody = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    type: walletTypes.optional(),
    minimumBalance: moneySchema.optional(),
    globalMinimumBalance: moneySchema.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const createWalletSchema = z.object({
  params: workspaceParams,
  body: createWalletBody,
});

export const getWalletsSchema = z.object({
  params: workspaceParams,
});

export const walletIdSchema = z.object({
  params: walletParams,
});

export const updateWalletSchema = z.object({
  params: walletParams,
  body: updateWalletBody,
});

// ==========================================
// SUB-WALLET VALIDATORS
// ==========================================

const subWalletParams = z.object({
  workspaceId: z.string().min(1, "Workspace ID is required"),
  walletId: z.string().min(1, "Wallet ID is required"),
});

const subWalletIdParams = subWalletParams.extend({
  subWalletId: z.string().min(1, "Sub-wallet ID is required"),
});

const createSubWalletBody = z.object({
  name: z.string().trim().min(1).max(80),

  allocationAmount: positiveMoneySchema,

  minimumBalance: moneySchema.optional().default("0"),

  note: z.string().trim().max(500).optional(),
});

const updateSubWalletBody = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),

    allocationAmount: moneySchema.optional(),

    minimumBalance: moneySchema.optional(),

    note: z.string().trim().max(500).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const createSubWalletSchema = z.object({
  params: subWalletParams,
  body: createSubWalletBody,
});

export const getSubWalletsSchema = z.object({
  params: subWalletParams,
});

export const subWalletIdSchema = z.object({
  params: subWalletIdParams,
});

export const updateSubWalletSchema = z.object({
  params: subWalletIdParams,
  body: updateSubWalletBody,
});

// ==========================================
// UNIFIED INCOME / EXPENSE VALIDATOR
// ==========================================

const transactionBody = z.object({
  type: z.enum(["INCOME", "EXPENSE"], {
    error: "Transaction type must be INCOME or EXPENSE",
  }),

  walletId: z.string().min(1, "Wallet ID is required"),

  amount: positiveMoneySchema,

  // Omitted or null means global/unallocated balance.
  subWalletId: z.string().min(1).nullable().optional(),

  // Category is optional.
  categoryId: z.string().min(1).nullable().optional(),

  note: z.string().trim().max(500).optional(),

  transactionDate: z
    .string()
    .datetime({ offset: true })
    .optional(),
});

export const createTransactionSchema = z.object({
  params: workspaceParams,
  body: transactionBody,
});

// ==========================================
// TRANSFER VALIDATORS
// ==========================================

const transferParams = z.object({
  workspaceId: z.string().min(1, "Workspace ID is required"),
  walletId: z.string().min(1, "Wallet ID is required"),
});

const transferIdParams = z.object({
  workspaceId: z.string().min(1, "Workspace ID is required"),
  transactionId: z.string().min(1, "Transaction ID is required"),
});

const positiveTransferAmount = positiveMoneySchema;

const transferCommonBody = z.object({
  amount: positiveTransferAmount,

  note: z.string().trim().max(500).optional(),

  transactionDate: z
    .string()
    .datetime({ offset: true })
    .optional(),
});

// Internal wallet-to-wallet transfer
export const createInternalTransferSchema = z.object({
  params: transferParams,

  body: transferCommonBody.extend({
    destinationWalletId: z.string().min(
      1,
      "Destination wallet is required"
    ),
  }),
});

// External money received temporarily
export const receiveExternalTransferSchema = z.object({
  params: transferParams,

  body: transferCommonBody.extend({
    counterpartyName: z.string().trim().min(1).max(150),
  }),
});

// External money returned
export const returnExternalTransferSchema = z.object({
  params: transferParams,

  body: transferCommonBody.extend({
    counterpartyName: z.string().trim().min(1).max(150),
  }),
});

// List transfers
export const getTransfersSchema = z.object({
  params: workspaceParams,

  query: z.object({
    walletId: z.string().min(1).optional(),
  }),
});

// Transfer details
export const transferDetailsSchema = z.object({
  params: transferIdParams,
});

// ==========================================
// TRANSACTION HISTORY VALIDATORS
// ==========================================

const transactionHistoryQuery = z
  .object({
    walletId: z.string().min(1).optional(),

    subWalletId: z.string().min(1).optional(),

    categoryId: z.string().min(1).optional(),

    type: z.enum([
      "INCOME",
      "EXPENSE",
      "TRANSFER",
    ]).optional(),

    startDate: z
      .string()
      .datetime({ offset: true })
      .optional(),

    endDate: z
      .string()
      .datetime({ offset: true })
      .optional(),

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .refine(
    (data) =>
      !data.startDate ||
      !data.endDate ||
      new Date(data.startDate) <= new Date(data.endDate),
    {
      message: "Start date must be before or equal to end date",
      path: ["endDate"],
    }
  );

export const getTransactionsSchema = z.object({
  params: workspaceParams,
  query: transactionHistoryQuery,
});

export const transactionDetailsSchema = z.object({
  params: z.object({
    workspaceId: z.string().min(1, "Workspace ID is required"),
    transactionId: z.string().min(1, "Transaction ID is required"),
  }),
});

// ==========================================
// FINANCE CATEGORY VALIDATORS
// ==========================================

// Create category
export const createCategorySchema = z.object({
  params: workspaceParams,

  body: z.object({
    name: z
      .string()
      .trim()
      .min(1, "Category name is required")
      .max(80),

    type: z.enum(["INCOME", "EXPENSE"], {
      error: "Category type must be INCOME or EXPENSE",
    }),
  }),
});

// Get active categories by transaction type
export const getCategoriesSchema = z.object({
  params: workspaceParams,

  query: z.object({
    type: z.enum(["INCOME", "EXPENSE"], {
      error: "Category type must be INCOME or EXPENSE",
    }),
  }),
});
