
import {
  createWorkspaceSubWallet,
  getWorkspaceSubWallets,
  getWorkspaceSubWalletDetails,
  updateWorkspaceSubWallet,
  deactivateWorkspaceSubWallet,
} from "../services/finance-subwallet.service.js";

export const createSubWalletController = async (req, res, next) => {
  try {
    const subWallet = await createWorkspaceSubWallet(
      req.user.id,
      req.params.workspaceId,
      req.params.walletId,
      req.body
    );

    res.status(201).json({
      success: true,
      message: "Sub-wallet created successfully",
      data: subWallet,
    });
  } catch (error) {
    next(error);
  }
};

export const getSubWalletsController = async (req, res, next) => {
  try {
    const result = await getWorkspaceSubWallets(
      req.user.id,
      req.params.workspaceId,
      req.params.walletId
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getSubWalletDetailsController = async (
  req,
  res,
  next
) => {
  try {
    const subWallet = await getWorkspaceSubWalletDetails(
      req.user.id,
      req.params.workspaceId,
      req.params.walletId,
      req.params.subWalletId
    );

    res.status(200).json({
      success: true,
      data: subWallet,
    });
  } catch (error) {
    next(error);
  }
};

export const updateSubWalletController = async (req, res, next) => {
  try {
    const subWallet = await updateWorkspaceSubWallet(
      req.user.id,
      req.params.workspaceId,
      req.params.walletId,
      req.params.subWalletId,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "Sub-wallet updated successfully",
      data: subWallet,
    });
  } catch (error) {
    next(error);
  }
};

export const deactivateSubWalletController = async (
  req,
  res,
  next
) => {
  try {
    const result = await deactivateWorkspaceSubWallet(
      req.user.id,
      req.params.workspaceId,
      req.params.walletId,
      req.params.subWalletId
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};
