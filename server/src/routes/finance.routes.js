import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware.js";
import { authorizeWorkspace } from "../middleware/workspace.middleware.js";
import { validate } from "../middleware/validate.middleware.js";

// ==========================================
// WALLET CONTROLLERS
// ==========================================

import {
  createWalletController,
  getWalletsController,
  getWalletDetailsController,
  updateWalletController,
  deactivateWalletController,
} from "../controllers/finance.controller.js";

// ==========================================
// SUB-WALLET CONTROLLERS
// ==========================================

import {
  createSubWalletController,
  getSubWalletsController,
  getSubWalletDetailsController,
  updateSubWalletController,
  deactivateSubWalletController,
} from "../controllers/finance-subwallet.controller.js";

// ==========================================
// TRANSACTION AND TRANSFER CONTROLLERS
// ==========================================
import {
  createTransactionController,
  createInternalTransferController,
  receiveExternalTransferController,
  returnExternalTransferController,
  getTransfersController,
  getTransferDetailsController,
  getTransactionsController,
  getTransactionDetailsController,
  createCategoryController,
  getCategoriesController,
} from "../controllers/finance-transaction.controller.js";

// ==========================================
// VALIDATORS
// ==========================================

import {
  createWalletSchema,
  getWalletsSchema,
  walletIdSchema,
  updateWalletSchema,
  createSubWalletSchema,
  getSubWalletsSchema,
  subWalletIdSchema,
  updateSubWalletSchema,
  createTransactionSchema,
  createInternalTransferSchema,
  receiveExternalTransferSchema,
  returnExternalTransferSchema,
  getTransfersSchema,
  transferDetailsSchema,
  getTransactionsSchema,
  transactionDetailsSchema,
  createCategorySchema,
  getCategoriesSchema,
} from "../validators/finance.validator.js";

const router = Router({ mergeParams: true });

router.use(authenticate, authorizeWorkspace);

// ==========================================
// WALLET ROUTES
// ==========================================

router.post("/wallets", validate(createWalletSchema), createWalletController);

router.get("/wallets", validate(getWalletsSchema), getWalletsController);

router.get(
  "/wallets/:walletId",
  validate(walletIdSchema),
  getWalletDetailsController,
);

router.patch(
  "/wallets/:walletId",
  validate(updateWalletSchema),
  updateWalletController,
);

router.delete(
  "/wallets/:walletId",
  validate(walletIdSchema),
  deactivateWalletController,
);

// ==========================================
// SUB-WALLET ROUTES
// ==========================================

router.post(
  "/wallets/:walletId/sub-wallets",
  validate(createSubWalletSchema),
  createSubWalletController,
);

router.get(
  "/wallets/:walletId/sub-wallets",
  validate(getSubWalletsSchema),
  getSubWalletsController,
);

router.get(
  "/wallets/:walletId/sub-wallets/:subWalletId",
  validate(subWalletIdSchema),
  getSubWalletDetailsController,
);

router.patch(
  "/wallets/:walletId/sub-wallets/:subWalletId",
  validate(updateSubWalletSchema),
  updateSubWalletController,
);

router.delete(
  "/wallets/:walletId/sub-wallets/:subWalletId",
  validate(subWalletIdSchema),
  deactivateSubWalletController,
);

// ==========================================
// UNIFIED INCOME / EXPENSE ROUTE
// ==========================================

router.post(
  "/transactions",
  validate(createTransactionSchema),
  createTransactionController,
);

// ==========================================
// TRANSFER ROUTES
// ==========================================

// Internal wallet-to-wallet transfer
router.post(
  "/wallets/:walletId/transfers/internal",
  validate(createInternalTransferSchema),
  createInternalTransferController,
);

// Receive external money
router.post(
  "/wallets/:walletId/transfers/external/receive",
  validate(receiveExternalTransferSchema),
  receiveExternalTransferController,
);

// Return external money
router.post(
  "/wallets/:walletId/transfers/external/return",
  validate(returnExternalTransferSchema),
  returnExternalTransferController,
);

// Get all workspace transfers
router.get("/transfers", validate(getTransfersSchema), getTransfersController);

// Get individual transfer details
router.get(
  "/transfers/:transactionId",
  validate(transferDetailsSchema),
  getTransferDetailsController,
);

// ==========================================
// TRANSACTION HISTORY ROUTES
// ==========================================

router.get(
  "/transactions",
  validate(getTransactionsSchema),
  getTransactionsController,
);

router.get(
  "/transactions/:transactionId",
  validate(transactionDetailsSchema),
  getTransactionDetailsController,
);

// Finance categories
router.post(
  "/categories",
  validate(createCategorySchema),
  createCategoryController
);

router.get(
  "/categories",
  validate(getCategoriesSchema),
  getCategoriesController
);

export default router;
