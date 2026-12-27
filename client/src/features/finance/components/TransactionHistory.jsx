
import React, { useCallback, useEffect, useState } from "react";
import { getTransactions } from "../../../services/finance.service.js";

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

const TransactionHistory = ({ workspaceId }) => {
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
    startDate: "",
    endDate: "",
    walletId: "",
  });

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchTransactions = useCallback(async (page = 1) => {
    if (!workspaceId) {
      setTransactions([]);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError("");

      const params = {
        page,
        limit: pagination.limit,
        ...(filters.type && { type: filters.type }),
        ...(filters.walletId && { walletId: filters.walletId }),
        ...(filters.startDate && { startDate: filters.startDate }),
        ...(filters.endDate && { endDate: filters.endDate }),
      };

      const response = await getTransactions(workspaceId, params);

      const result = response?.data?.data;

      if (!Array.isArray(result?.transactions)) {
        throw new Error("Invalid transaction response received.");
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
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load transactions."
      );
    } finally {
      setIsLoading(false);
    }
  }, [workspaceId, filters, pagination.limit]);

  useEffect(() => {
    fetchTransactions(1);
  }, [fetchTransactions]);

  const handleFilterChange = (key, value) => {
    setFilters((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const clearFilters = () => {
    setFilters({
      type: "",
      startDate: "",
      endDate: "",
      walletId: "",
    });
  };

  const getTransactionLabel = (transaction) => {
    if (transaction.type === "TRANSFER") {
      return "Transfer";
    }

    return transaction.category?.name || "Uncategorized";
  };

  const getTransactionDescription = (transaction) => {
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
      transaction.wallet?.name ||
      "Transaction"
    );
  };

  const getAmountPrefix = (transaction) => {
    if (transaction.type === "INCOME") return "+";
    if (transaction.type === "EXPENSE") return "−";
    return "";
  };

  const getAmountColor = (type) => {
    if (type === "INCOME") return "text-emerald-700";
    if (type === "EXPENSE") return "text-red-600";
    return "text-[#20231F]";
  };

  const getTypeStyle = (type) => {
    if (type === "INCOME") {
      return "bg-emerald-50 text-emerald-700";
    }

    if (type === "EXPENSE") {
      return "bg-red-50 text-red-700";
    }

    return "bg-gray-100 text-gray-700";
  };

  return (
    <section className="space-y-4">
      {/* Heading */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-[#20231F]">
            Transaction history
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Review and track your financial activity.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchTransactions(pagination.page)}
          disabled={isLoading}
          className="rounded-xl border border-[#E7E7E2] bg-white px-4 py-2.5 text-sm font-medium text-[#20231F] hover:bg-[#F7F7F4] disabled:opacity-50"
        >
          ↻ Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-[#E7E7E2] bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="text-xs font-medium text-gray-500">
              Transaction type
            </label>
            <select
              value={filters.type}
              onChange={(event) =>
                handleFilterChange("type", event.target.value)
              }
              className="mt-1.5 w-full rounded-xl border border-[#E7E7E2] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#20231F]"
            >
              <option value="">All transactions</option>
              <option value="INCOME">Income</option>
              <option value="EXPENSE">Expense</option>
              <option value="TRANSFER">Transfer</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-gray-500">
              From date
            </label>
            <input
              type="date"
              value={filters.startDate}
              max={filters.endDate || undefined}
              onChange={(event) =>
                handleFilterChange("startDate", event.target.value)
              }
              className="mt-1.5 w-full rounded-xl border border-[#E7E7E2] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#20231F]"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-gray-500">
              To date
            </label>
            <input
              type="date"
              value={filters.endDate}
              min={filters.startDate || undefined}
              onChange={(event) =>
                handleFilterChange("endDate", event.target.value)
              }
              className="mt-1.5 w-full rounded-xl border border-[#E7E7E2] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#20231F]"
            />
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={clearFilters}
              className="w-full rounded-xl border border-[#E7E7E2] px-3 py-2.5 text-sm font-medium text-gray-600 hover:bg-[#F7F7F4]"
            >
              Clear filters
            </button>
          </div>
        </div>
      </div>

      {/* Transaction list */}
      <div className="overflow-hidden rounded-2xl border border-[#E7E7E2] bg-white">
        {isLoading ? (
          <div className="space-y-4 p-5">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-14 animate-pulse rounded-xl bg-[#F7F7F4]"
              />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              onClick={() => fetchTransactions(1)}
              className="mt-3 text-sm font-semibold text-[#20231F] underline"
            >
              Try again
            </button>
          </div>
        ) : transactions.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="font-medium text-[#20231F]">
              No transactions found
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Your transactions will appear here.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead className="border-b border-[#E7E7E2] bg-[#FAFAF8]">
                  <tr>
                    {[
                      "Transaction",
                      "Category",
                      "Wallet",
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

                <tbody className="divide-y divide-[#E7E7E2]">
                  {transactions.map((transaction) => (
                    <tr
                      key={transaction.id}
                      className="transition hover:bg-[#FAFAF8]"
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-[#20231F]">
                          {getTransactionDescription(transaction)}
                        </p>
                        <span
                          className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${getTypeStyle(transaction.type)}`}
                        >
                          {transaction.type}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-600">
                        {getTransactionLabel(transaction)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-600">
                        {transaction.wallet?.name ||
                          transaction.transferFromWallet?.name ||
                          transaction.transferToWallet?.name ||
                          "—"}
                        {transaction.subWallet?.name && (
                          <p className="mt-0.5 text-xs text-gray-400">
                            {transaction.subWallet.name}
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-500">
                        {formatDate(transaction.transactionDate)}
                      </td>

                      <td
                        className={`whitespace-nowrap px-5 py-4 text-sm font-semibold ${getAmountColor(transaction.type)}`}
                      >
                        {getAmountPrefix(transaction)}
                        {formatCurrency(transaction.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile list */}
            <div className="divide-y divide-[#E7E7E2] md:hidden">
              {transactions.map((transaction) => (
                <div key={transaction.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#20231F]">
                        {getTransactionDescription(transaction)}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {getTransactionLabel(transaction)}
                      </p>
                    </div>

                    <p
                      className={`shrink-0 text-sm font-semibold ${getAmountColor(transaction.type)}`}
                    >
                      {getAmountPrefix(transaction)}
                      {formatCurrency(transaction.amount)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-medium ${getTypeStyle(transaction.type)}`}
                    >
                      {transaction.type}
                    </span>

                    <span className="text-xs text-gray-500">
                      {transaction.wallet?.name ||
                        transaction.transferFromWallet?.name ||
                        transaction.transferToWallet?.name ||
                        "—"}{" "}
                      · {formatDate(transaction.transactionDate)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            <div className="flex flex-col justify-between gap-3 border-t border-[#E7E7E2] px-4 py-4 sm:flex-row sm:items-center sm:px-5">
              <p className="text-xs text-gray-500">
                Showing {transactions.length} of {pagination.total}{" "}
                transactions
              </p>

              <div className="flex items-center gap-2">
                <button
                  disabled={!pagination.hasPreviousPage || isLoading}
                  onClick={() =>
                    fetchTransactions(pagination.page - 1)
                  }
                  className="rounded-lg border border-[#E7E7E2] px-3 py-2 text-sm font-medium text-[#20231F] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="px-2 text-sm text-gray-500">
                  {pagination.page} / {pagination.totalPages}
                </span>

                <button
                  disabled={!pagination.hasNextPage || isLoading}
                  onClick={() =>
                    fetchTransactions(pagination.page + 1)
                  }
                  className="rounded-lg border border-[#E7E7E2] px-3 py-2 text-sm font-medium text-[#20231F] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default TransactionHistory;
