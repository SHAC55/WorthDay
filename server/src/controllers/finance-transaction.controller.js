import {
  createWorkspaceTransaction,
  getWorkspaceTransactions,
  getWorkspaceTransactionDetails,
  createWorkspaceCategory,
getWorkspaceCategories,
} from "../services/finance-transaction.service.js";

import {
  createInternalTransfer,
  receiveExternalTransfer,
  returnExternalTransfer,
  getWorkspaceTransfers,
  getWorkspaceTransferDetails,
} from "../services/finance.service.js";

// ==========================================
// CREATE INCOME / EXPENSE TRANSACTION
// ==========================================

export const createTransactionController = async (
  req,
  res,
  next
) => {
  try {
    const data = await createWorkspaceTransaction(
      req.user.id,
      req.params.workspaceId,
      req.body
    );

    res.status(201).json({
      success: true,
      message: `${req.body.type} recorded successfully`,
      data,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// INTERNAL WALLET TRANSFER
// ==========================================

export const createInternalTransferController = async (
  req,
  res,
  next
) => {
  try {
    const data = await createInternalTransfer(
      req.user.id,
      req.params.workspaceId,
      req.params.walletId,
      req.body
    );

    res.status(201).json({
      success: true,
      message: "Internal transfer completed successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// RECEIVE EXTERNAL MONEY
// ==========================================

export const receiveExternalTransferController = async (
  req,
  res,
  next
) => {
  try {
    const data = await receiveExternalTransfer(
      req.user.id,
      req.params.workspaceId,
      req.params.walletId,
      req.body
    );

    res.status(201).json({
      success: true,
      message: "External money received successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// RETURN EXTERNAL MONEY
// ==========================================

export const returnExternalTransferController = async (
  req,
  res,
  next
) => {
  try {
    const data = await returnExternalTransfer(
      req.user.id,
      req.params.workspaceId,
      req.params.walletId,
      req.body
    );

    res.status(201).json({
      success: true,
      message: "External money returned successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET ALL TRANSFERS
// ==========================================

export const getTransfersController = async (
  req,
  res,
  next
) => {
  try {
    const data = await getWorkspaceTransfers(
      req.params.workspaceId,
      req.query
    );

    res.status(200).json({
      success: true,
      message: "Transfers fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET TRANSFER DETAILS
// ==========================================

export const getTransferDetailsController = async (
  req,
  res,
  next
) => {
  try {
    const data = await getWorkspaceTransferDetails(
      req.params.workspaceId,
      req.params.transactionId
    );

    res.status(200).json({
      success: true,
      message: "Transfer details fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET ALL TRANSACTIONS
// ==========================================

export const getTransactionsController = async (
  req,
  res,
  next
) => {
  try {
    const {
      page,
      limit,
      ...filters
    } = req.query;

    const data = await getWorkspaceTransactions(
      req.params.workspaceId,
      filters,
      {
        page,
        limit,
      }
    );

    res.status(200).json({
      success: true,
      message: "Transactions fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// GET TRANSACTION DETAILS
// ==========================================

export const getTransactionDetailsController = async (
  req,
  res,
  next
) => {
  try {
    const data = await getWorkspaceTransactionDetails(
      req.params.workspaceId,
      req.params.transactionId
    );

    res.status(200).json({
      success: true,
      message: "Transaction details fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// CATEGORY CONTROLLERS
// ==========================================

export const createCategoryController = async (req, res, next) => {
  try {
    const data = await createWorkspaceCategory(
      req.params.workspaceId,
      req.validated.body
    );

    res.status(201).json({
      success: true,
      message: "Category created successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const getCategoriesController = async (req, res, next) => {
  try {
    const data = await getWorkspaceCategories(
      req.params.workspaceId,
      req.validated.query.type
    );

    res.status(200).json({
      success: true,
      message: "Categories fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};