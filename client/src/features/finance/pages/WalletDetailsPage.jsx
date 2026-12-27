
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import useWorkspace from "../../../hooks/useWorkspace.js";

import {
  getWalletDetails,
  getSubWallets,
  getTransactions,
} from "../../../services/finance.service.js";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const formatCurrency = (value) =>
  currencyFormatter.format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
};

const getTypeStyle = (type) => {
  if (type === "INCOME") {
    return {
      label: "Income",
      sign: "+",
      color: "text-emerald-700",
      badge: "bg-emerald-50 text-emerald-700",
    };
  }

  if (type === "EXPENSE") {
    return {
      label: "Expense",
      sign: "−",
      color: "text-red-600",
      badge: "bg-red-50 text-red-700",
    };
  }

  return {
    label: "Transfer",
    sign: "",
    color: "text-[#20231F]",
    badge: "bg-gray-100 text-gray-700",
  };
};

const WalletDetailsPage = () => {
  const { walletId } = useParams();
  const navigate = useNavigate();

  // Workspace must be initialized before callbacks.
  const { activeWorkspace } = useWorkspace();
  const workspaceId = activeWorkspace?.id;

  const [wallet, setWallet] = useState(null);
  const [subWallets, setSubWallets] = useState([]);
  const [transactions, setTransactions] = useState([]);

  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  const [filters, setFilters] = useState({
    type: "",
    subWalletId: "",
    startDate: "",
    endDate: "",
  });

  const [isWalletLoading, setIsWalletLoading] = useState(true);
  const [isTransactionsLoading, setIsTransactionsLoading] =
    useState(true);
  const [error, setError] = useState("");
  const [transactionError, setTransactionError] = useState("");

  // Fetch wallet and its sub-wallets
  const fetchWalletDetails = useCallback(async () => {
    if (!workspaceId || !walletId) return;

    try {
      setIsWalletLoading(true);
      setError("");

      const [walletResponse, subWalletResponse] = await Promise.all([
        getWalletDetails(workspaceId, walletId),
        getSubWallets(workspaceId, walletId),
      ]);

      const walletData = walletResponse?.data?.data;
      const subWalletData = subWalletResponse?.data?.data;

      if (!walletData) {
        throw new Error("Wallet not found.");
      }

      setWallet(walletData);
      setSubWallets(
        Array.isArray(subWalletData) ? subWalletData : []
      );
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load wallet details."
      );
    } finally {
      setIsWalletLoading(false);
    }
  }, [workspaceId, walletId]);

  // Fetch wallet transactions
  const fetchTransactions = useCallback(
    async (page = 1) => {
      if (!workspaceId || !walletId) return;

      try {
        setIsTransactionsLoading(true);
        setTransactionError("");

        const params = {
          page,
          limit: 10,
          walletId,
          ...(filters.type && { type: filters.type }),
          ...(filters.subWalletId && {
            subWalletId: filters.subWalletId,
          }),
          ...(filters.startDate && {
            startDate: filters.startDate,
          }),
          ...(filters.endDate && {
            endDate: filters.endDate,
          }),
        };

        const response = await getTransactions(workspaceId, params);
        const result = response?.data?.data;

        if (!Array.isArray(result?.transactions)) {
          throw new Error("Invalid transaction response.");
        }

        setTransactions(result.transactions);
        setPagination(
          result.pagination || {
            total: result.transactions.length,
            page,
            limit: 10,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false,
          }
        );
      } catch (err) {
        setTransactionError(
          err?.response?.data?.message ||
            err?.message ||
            "Unable to load transactions."
        );
      } finally {
        setIsTransactionsLoading(false);
      }
    },
    [workspaceId, walletId, filters]
  );

  useEffect(() => {
    if (workspaceId && walletId) {
      fetchWalletDetails();
    }
  }, [workspaceId, walletId, fetchWalletDetails]);

  useEffect(() => {
    if (workspaceId && walletId) {
      fetchTransactions(1);
    }
  }, [workspaceId, walletId, fetchTransactions]);

  const handleFilterChange = (key, value) => {
    setFilters((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const clearFilters = () => {
    setFilters({
      type: "",
      subWalletId: "",
      startDate: "",
      endDate: "",
    });
  };

  const hasFilters = Object.values(filters).some(Boolean);

  const getDescription = (transaction) => {
    if (transaction.type === "TRANSFER") {
      const from =
        transaction.transferFromWallet?.name || "External";
      const to =
        transaction.transferToWallet?.name || "External";

      return `${from} → ${to}`;
    }

    return (
      transaction.note ||
      transaction.subWallet?.name ||
      transaction.category?.name ||
      "Transaction"
    );
  };

  if (isWalletLoading) {
    return (
      <div className="space-y-5">
        <div className="h-10 w-48 animate-pulse rounded-lg bg-white" />
        <div className="h-48 animate-pulse rounded-2xl bg-white" />
        <div className="h-64 animate-pulse rounded-2xl bg-white" />
      </div>
    );
  }

  if (error || !wallet) {
    return (
      <div className="rounded-2xl border border-[#E7E7E2] bg-white p-8 text-center">
        <h2 className="font-semibold text-[#20231F]">
          Unable to load wallet
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          {error || "The requested wallet could not be found."}
        </p>

        <button
          type="button"
          onClick={() => navigate("/app/finance")}
          className="mt-5 rounded-xl bg-[#F4E45A] px-4 py-2.5 text-sm font-semibold text-[#20231F]"
        >
          Back to finance
        </button>
      </div>
    );
  }

  const activeSubWallets = subWallets.filter(
    (item) => item.isActive
  );

  return (
    <div className="space-y-7">
      {/* Header */}
      <header>
        <button
          type="button"
          onClick={() => navigate("/app/finance")}
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-[#20231F]"
        >
          ← Back to finance
        </button>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-gray-500">Finance / Wallets</p>

            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#20231F]">
              {wallet.name}
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              {wallet.type} wallet details and activity.
            </p>
          </div>

          <span
            className={`w-fit rounded-full px-3 py-1.5 text-xs font-medium ${
              wallet.isMinimumBalanceBreached
                ? "bg-red-50 text-red-700"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {wallet.isMinimumBalanceBreached
              ? "Below minimum balance"
              : "Active wallet"}
          </span>
        </div>
      </header>

      {/* Wallet overview */}
      <section className="rounded-2xl border border-[#E7E7E2] bg-white p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-medium text-gray-500">
              Current wallet balance
            </p>

            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#20231F] sm:text-4xl">
              {formatCurrency(wallet.currentBalance)}
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              {wallet.type} account
            </p>
          </div>

          <div className="grid grid-cols-2 gap-5 sm:gap-8">
            <div>
              <p className="text-xl font-semibold text-[#20231F]">
                {activeSubWallets.length}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Sub-wallets
              </p>
            </div>

            <div>
              <p className="text-xl font-semibold text-[#20231F]">
                {pagination.total}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Transactions
              </p>
            </div>
          </div>
        </div>

        <div className="mt-7 grid gap-3 border-t border-[#E7E7E2] pt-5 sm:grid-cols-2">
          <div className="rounded-xl bg-[#F7F7F4] p-4">
            <p className="text-xs text-gray-500">
              Minimum balance
            </p>
            <p className="mt-2 font-semibold text-[#20231F]">
              {formatCurrency(wallet.minimumBalance)}
            </p>
          </div>

          <div className="rounded-xl bg-[#F7F7F4] p-4">
            <p className="text-xs text-gray-500">
              Global minimum balance
            </p>
            <p className="mt-2 font-semibold text-[#20231F]">
              {formatCurrency(wallet.globalMinimumBalance)}
            </p>
          </div>
        </div>
      </section>

      {/* Sub-wallets */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#20231F]">
              Sub-wallets
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Allocations within {wallet.name}.
            </p>
          </div>

          <span className="text-sm text-gray-500">
            {activeSubWallets.length} total
          </span>
        </div>

        {activeSubWallets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D8D8D1] bg-white p-8 text-center">
            <p className="font-medium text-[#20231F]">
              No sub-wallets found
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Sub-wallets created under this wallet will appear here.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {activeSubWallets.map((subWallet) => (
              <article
                key={subWallet.id}
                className="rounded-2xl border border-[#E7E7E2] bg-white p-5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F7F4] text-lg text-[#20231F]">
                    ◈
                  </div>

                  <span className="text-xs text-gray-400">
                    Active
                  </span>
                </div>

                <h3 className="mt-4 font-semibold text-[#20231F]">
                  {subWallet.name}
                </h3>

                <p className="mt-1 text-xs text-gray-500">
                  Allocated amount
                </p>

                <p className="mt-2 text-xl font-semibold text-[#20231F]">
                  {formatCurrency(subWallet.allocationAmount)}
                </p>

                <div className="mt-4 border-t border-[#E7E7E2] pt-3">
                  <p className="text-xs text-gray-500">
                    Minimum balance
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#20231F]">
                    {formatCurrency(subWallet.minimumBalance)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Transaction history */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-[#20231F]">
            Wallet transactions
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Financial activity associated with {wallet.name}.
          </p>
        </div>

        {/* Filters */}
        <div className="rounded-2xl border border-[#E7E7E2] bg-white p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={filters.type}
              onChange={(e) =>
                handleFilterChange("type", e.target.value)
              }
              className="w-full rounded-xl border border-[#E7E7E2] bg-[#FAFAF8] px-3 py-2.5 text-sm outline-none"
            >
              <option value="">All types</option>
              <option value="INCOME">Income</option>
              <option value="EXPENSE">Expense</option>
              <option value="TRANSFER">Transfer</option>
            </select>

            <select
              value={filters.subWalletId}
              onChange={(e) =>
                handleFilterChange("subWalletId", e.target.value)
              }
              className="w-full rounded-xl border border-[#E7E7E2] bg-[#FAFAF8] px-3 py-2.5 text-sm outline-none"
            >
              <option value="">All sub-wallets</option>
              {activeSubWallets.map((subWallet) => (
                <option key={subWallet.id} value={subWallet.id}>
                  {subWallet.name}
                </option>
              ))}
            </select>

            <input
              type="date"
              aria-label="Start date"
              value={filters.startDate}
              max={filters.endDate || undefined}
              onChange={(e) =>
                handleFilterChange("startDate", e.target.value)
              }
              className="w-full rounded-xl border border-[#E7E7E2] bg-[#FAFAF8] px-3 py-2.5 text-sm outline-none"
            />

            <div className="flex gap-2">
              <input
                type="date"
                aria-label="End date"
                value={filters.endDate}
                min={filters.startDate || undefined}
                onChange={(e) =>
                  handleFilterChange("endDate", e.target.value)
                }
                className="min-w-0 flex-1 rounded-xl border border-[#E7E7E2] bg-[#FAFAF8] px-3 py-2.5 text-sm outline-none"
              />

              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="shrink-0 rounded-xl border border-[#E7E7E2] px-3 text-xs font-medium text-gray-600 hover:bg-[#F7F7F4]"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Transaction list */}
        <div className="overflow-hidden rounded-2xl border border-[#E7E7E2] bg-white">
          {isTransactionsLoading ? (
            <div className="space-y-4 p-5">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-14 animate-pulse rounded-lg bg-[#F7F7F4]"
                />
              ))}
            </div>
          ) : transactionError ? (
            <div className="p-8 text-center">
              <p className="text-sm text-red-600">
                {transactionError}
              </p>
              <button
                type="button"
                onClick={() => fetchTransactions(1)}
                className="mt-3 text-sm font-semibold underline"
              >
                Try again
              </button>
            </div>
          ) : transactions.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-medium text-[#20231F]">
                No transactions found
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Transactions associated with this wallet will appear here.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left">
                  <thead className="bg-[#FAFAF8]">
                    <tr className="border-b border-[#E7E7E2]">
                      {[
                        "Transaction",
                        "Category",
                        "Sub-wallet",
                        "Date",
                        "Amount",
                      ].map((heading) => (
                        <th
                          key={heading}
                          className="whitespace-nowrap px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#F0F0EB]">
                    {transactions.map((transaction) => {
                      const details = getTypeStyle(transaction.type);

                      return (
                        <tr
                          key={transaction.id}
                          className="hover:bg-[#FAFAF8]"
                        >
                          <td className="px-5 py-4">
                            <p className="max-w-[250px] truncate text-sm font-medium text-[#20231F]">
                              {getDescription(transaction)}
                            </p>
                            <span
                              className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${details.badge}`}
                            >
                              {details.label}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-sm text-gray-600">
                            {transaction.category?.name || "—"}
                          </td>

                          <td className="px-5 py-4 text-sm text-gray-600">
                            {transaction.subWallet?.name || "Global"}
                          </td>

                          <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-500">
                            {formatDate(transaction.transactionDate)}
                          </td>

                          <td
                            className={`whitespace-nowrap px-5 py-4 text-right text-sm font-semibold ${details.color}`}
                          >
                            {details.sign}
                            {formatCurrency(transaction.amount)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile */}
              <div className="divide-y divide-[#F0F0EB] md:hidden">
                {transactions.map((transaction) => {
                  const details = getTypeStyle(transaction.type);

                  return (
                    <div
                      key={transaction.id}
                      className="flex items-center justify-between gap-3 p-4"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#20231F]">
                          {getDescription(transaction)}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {transaction.category?.name || details.label}
                          {" · "}
                          {formatDate(transaction.transactionDate)}
                        </p>
                      </div>

                      <p
                        className={`shrink-0 text-sm font-semibold ${details.color}`}
                      >
                        {details.sign}
                        {formatCurrency(transaction.amount)}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              <div className="flex flex-col justify-between gap-3 border-t border-[#E7E7E2] px-5 py-4 sm:flex-row sm:items-center">
                <p className="text-xs text-gray-500">
                  Showing {transactions.length} of {pagination.total} transactions
                </p>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={!pagination.hasPreviousPage}
                    onClick={() =>
                      fetchTransactions(pagination.page - 1)
                    }
                    className="rounded-lg border border-[#E7E7E2] px-3 py-2 text-sm disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <span className="text-sm text-gray-500">
                    {pagination.page} / {pagination.totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={!pagination.hasNextPage}
                    onClick={() =>
                      fetchTransactions(pagination.page + 1)
                    }
                    className="rounded-lg border border-[#E7E7E2] px-3 py-2 text-sm disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
};

export default WalletDetailsPage;
