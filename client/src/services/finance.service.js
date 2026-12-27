
import api from "./api.js";

const financeUrl = (workspaceId) =>
  `/workspaces/${workspaceId}/finance`;

// ==========================================
// WALLETS
// ==========================================

export const getWallets = (workspaceId) =>
  api.get(`${financeUrl(workspaceId)}/wallets`);

export const getWalletDetails = (workspaceId, walletId) =>
  api.get(`${financeUrl(workspaceId)}/wallets/${walletId}`);

export const createWallet = (workspaceId, data) =>
  api.post(`${financeUrl(workspaceId)}/wallets`, data);

export const updateWallet = (workspaceId, walletId, data) =>
  api.patch(`${financeUrl(workspaceId)}/wallets/${walletId}`, data);

export const deactivateWallet = (workspaceId, walletId) =>
  api.delete(`${financeUrl(workspaceId)}/wallets/${walletId}`);

// ==========================================
// SUB-WALLETS
// ==========================================

export const getSubWallets = (workspaceId, walletId) =>
  api.get(`${financeUrl(workspaceId)}/wallets/${walletId}/sub-wallets`);

export const getSubWalletDetails = (workspaceId, walletId, subWalletId) =>
  api.get(
    `${financeUrl(workspaceId)}/wallets/${walletId}/sub-wallets/${subWalletId}`
  );

export const createSubWallet = (workspaceId, walletId, data) =>
  api.post(
    `${financeUrl(workspaceId)}/wallets/${walletId}/sub-wallets`,
    data
  );

export const updateSubWallet = (workspaceId, walletId, subWalletId, data) =>
  api.patch(
    `${financeUrl(workspaceId)}/wallets/${walletId}/sub-wallets/${subWalletId}`,
    data
  );

export const deactivateSubWallet = (workspaceId, walletId, subWalletId) =>
  api.delete(
    `${financeUrl(workspaceId)}/wallets/${walletId}/sub-wallets/${subWalletId}`
  );

// ==========================================
// INCOME / EXPENSE TRANSACTIONS
// ==========================================

export const createTransaction = (workspaceId, data) =>
  api.post(`${financeUrl(workspaceId)}/transactions`, data);

export const getTransactions = (workspaceId, params = {}) =>
  api.get(`${financeUrl(workspaceId)}/transactions`, { params });

export const getTransactionDetails = (workspaceId, transactionId) =>
  api.get(
    `${financeUrl(workspaceId)}/transactions/${transactionId}`
  );

// ==========================================
// CATEGORIES
// ==========================================

export const createCategory = (workspaceId, data) =>
  api.post(`${financeUrl(workspaceId)}/categories`, data);

export const getCategories = (workspaceId, type) =>
  api.get(`${financeUrl(workspaceId)}/categories`, {
    params: { type },
  });

// ==========================================
// TRANSFERS
// ==========================================

export const createInternalTransfer = (workspaceId, walletId, data) =>
  api.post(
    `${financeUrl(workspaceId)}/wallets/${walletId}/transfers/internal`,
    data
  );

export const receiveExternalTransfer = (workspaceId, walletId, data) =>
  api.post(
    `${financeUrl(workspaceId)}/wallets/${walletId}/transfers/external/receive`,
    data
  );

export const returnExternalTransfer = (workspaceId, walletId, data) =>
  api.post(
    `${financeUrl(workspaceId)}/wallets/${walletId}/transfers/external/return`,
    data
  );

export const getTransfers = (workspaceId, params = {}) =>
  api.get(`${financeUrl(workspaceId)}/transfers`, { params });

export const getTransferDetails = (workspaceId, transactionId) =>
  api.get(
    `${financeUrl(workspaceId)}/transfers/${transactionId}`
  );
