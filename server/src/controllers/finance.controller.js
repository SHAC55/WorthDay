
import {
  createWorkspaceWallet,
  getWorkspaceWallets,
  getWorkspaceWalletDetails,
  updateWorkspaceWallet,
  deactivateWorkspaceWallet,
} from "../services/finance.service.js";

export const createWalletController = async (req, res, next) => {
  try {
    const wallet = await createWorkspaceWallet(
      req.user.id,
      req.params.workspaceId,
      req.body
    );

    res.status(201).json({
      success: true,
      message: "Wallet created successfully",
      data: wallet,
    });
  } catch (error) {
    next(error);
  }
};

export const getWalletsController = async (req, res, next) => {
  try {
    const wallets = await getWorkspaceWallets(
      req.user.id,
      req.params.workspaceId
    );

    res.status(200).json({
      success: true,
      data: wallets,
    });
  } catch (error) {
    next(error);
  }
};

export const getWalletDetailsController = async (req, res, next) => {
  try {
    const wallet = await getWorkspaceWalletDetails(
      req.user.id,
      req.params.workspaceId,
      req.params.walletId
    );

    res.status(200).json({
      success: true,
      data: wallet,
    });
  } catch (error) {
    next(error);
  }
};

export const updateWalletController = async (req, res, next) => {
  try {
    const wallet = await updateWorkspaceWallet(
      req.user.id,
      req.params.workspaceId,
      req.params.walletId,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "Wallet updated successfully",
      data: wallet,
    });
  } catch (error) {
    next(error);
  }
};

export const deactivateWalletController = async (req, res, next) => {
  try {
    const result = await deactivateWorkspaceWallet(
      req.user.id,
      req.params.workspaceId,
      req.params.walletId
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};
