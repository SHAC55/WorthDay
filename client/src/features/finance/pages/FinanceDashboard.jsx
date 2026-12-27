
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { Link } from "react-router-dom";

import { getWallets } from "../../../services/finance.service.js";
import useWorkspace from "../../../hooks/useWorkspace.js";
import TransactionDrawer from "../components/TransactionDrawer.jsx";
import TransactionHistory from "../components/TransactionHistory.jsx";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const formatCurrency = (value) =>
  currencyFormatter.format(Number(value) || 0);

const WalletIcon = ({ type }) => {
  const icon =
    type === "BANK" ? "🏦" : type === "CASH" ? "💵" : "💼";

  return (
    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F7F7F4] text-xl">
      {icon}
    </div>
  );
};

const FinanceDashboard = () => {
  const { activeWorkspace } = useWorkspace();

  const [wallets, setWallets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [isTransactionDrawerOpen, setIsTransactionDrawerOpen] =
    useState(false);

  const fetchWallets = useCallback(async () => {
    if (!activeWorkspace?.id) {
      setWallets([]);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError("");

      const response = await getWallets(activeWorkspace.id);
      const walletData = response?.data?.data;

      if (!Array.isArray(walletData)) {
        throw new Error("Invalid wallet response received from server.");
      }

      setWallets(walletData.filter((wallet) => wallet.isActive));
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load your wallets."
      );
    } finally {
      setIsLoading(false);
    }
  }, [activeWorkspace?.id]);

  useEffect(() => {
    fetchWallets();
  }, [fetchWallets]);

  const totalBalance = useMemo(
    () =>
      wallets.reduce(
        (total, wallet) =>
          total + (Number(wallet.currentBalance) || 0),
        0
      ),
    [wallets]
  );

  const totalWallets = wallets.length;

  const totalSubWallets = wallets.reduce(
    (total, wallet) =>
      total +
      (wallet.subWallets?.filter((item) => item.isActive).length || 0),
    0
  );

  const breachedWallets = wallets.filter(
    (wallet) => wallet.isMinimumBalanceBreached
  );

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-gray-500">Finance</p>

          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#20231F]">
            Financial overview
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Track your wallets and manage your money.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={fetchWallets}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E7E7E2] bg-white px-4 py-2.5 text-sm font-medium text-[#20231F] transition hover:bg-[#F7F7F4] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>↻</span>
            Refresh
          </button>

          <button
            onClick={() => setIsTransactionDrawerOpen(true)}
            disabled={wallets.length === 0 || isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F4E45A] px-4 py-2.5 text-sm font-semibold text-[#20231F] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="text-lg leading-none">+</span>
            Add transaction
          </button>
        </div>
      </div>

      {/* Loading */}
      {isLoading ? (
        <div className="space-y-5">
          <div className="h-36 animate-pulse rounded-2xl bg-white" />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-36 animate-pulse rounded-2xl bg-white"
              />
            ))}
          </div>
        </div>
      ) : error ? (
        /* Error */
        <div className="rounded-2xl border border-red-200 bg-white p-6">
          <h2 className="font-semibold text-[#20231F]">
            Couldn't load your finances
          </h2>

          <p className="mt-2 text-sm text-gray-500">{error}</p>

          <button
            onClick={fetchWallets}
            className="mt-4 rounded-xl bg-[#F4E45A] px-4 py-2.5 text-sm font-semibold text-[#20231F] hover:brightness-95"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          {/* Summary */}
          <section className="rounded-2xl border border-[#E7E7E2] bg-white p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <div>
                <p className="text-sm font-medium text-gray-500">
                  Total wallet balance
                </p>

                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#20231F] sm:text-4xl">
                  {formatCurrency(totalBalance)}
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                  Combined current balance across your active wallets
                </p>
              </div>

              <div className="flex gap-8">
                <div>
                  <p className="text-2xl font-semibold text-[#20231F]">
                    {totalWallets}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">Wallets</p>
                </div>

                <div>
                  <p className="text-2xl font-semibold text-[#20231F]">
                    {totalSubWallets}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Sub-wallets
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Minimum balance warning */}
          {breachedWallets.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-900">
                Minimum balance alert
              </p>

              <p className="mt-1 text-sm text-amber-800">
                {breachedWallets.length} wallet
                {breachedWallets.length > 1 ? "s have" : " has"} breached
                its configured minimum balance.
              </p>
            </div>
          )}

          {/* Wallets */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-[#20231F]">
                  Your wallets
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Overview of your connected and cash wallets.
                </p>
              </div>

              <span className="text-sm text-gray-500">
                {totalWallets} total
              </span>
            </div>

            {wallets.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D8D8D1] bg-white px-6 py-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#F7F7F4] text-2xl">
                  🏦
                </div>

                <h3 className="mt-4 font-semibold text-[#20231F]">
                  No wallets yet
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500">
                  Create a wallet to start tracking your income, expenses
                  and balances.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {wallets.map((wallet) => {
                  const activeSubWallets =
                    wallet.subWallets?.filter(
                      (item) => item.isActive
                    ) || [];

                  return (
                    <Link
                      key={wallet.id}
                      to={`/app/finance/wallets/${wallet.id}`}
                      aria-label={`View ${wallet.name} wallet details`}
                      className="group block rounded-2xl border border-[#E7E7E2] bg-white p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[#D5D5CE] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4E45A]"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <WalletIcon type={wallet.type} />

                          <div>
                            <h3 className="font-semibold text-[#20231F]">
                              {wallet.name}
                            </h3>

                            <p className="mt-0.5 text-xs text-gray-500">
                              {wallet.type}
                            </p>
                          </div>
                        </div>

                        {wallet.isMinimumBalanceBreached && (
                          <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">
                            Below minimum
                          </span>
                        )}
                      </div>

                      <div className="mt-6">
                        <p className="text-xs text-gray-500">
                          Current balance
                        </p>

                        <p className="mt-1 text-2xl font-semibold tracking-tight text-[#20231F]">
                          {formatCurrency(wallet.currentBalance)}
                        </p>
                      </div>

                      <div className="mt-5 space-y-3 border-t border-[#E7E7E2] pt-4">
                        <div className="flex justify-between gap-3 text-sm">
                          <span className="text-gray-500">
                            Minimum balance
                          </span>

                          <span className="font-medium text-[#20231F]">
                            {formatCurrency(wallet.minimumBalance)}
                          </span>
                        </div>

                        <div className="flex justify-between gap-3 text-sm">
                          <span className="text-gray-500">
                            Global minimum
                          </span>

                          <span className="font-medium text-[#20231F]">
                            {formatCurrency(wallet.globalMinimumBalance)}
                          </span>
                        </div>
                      </div>

                      {activeSubWallets.length > 0 && (
                        <div className="mt-5 border-t border-[#E7E7E2] pt-4">
                          <div className="mb-3 flex items-center justify-between">
                            <p className="text-sm font-semibold text-[#20231F]">
                              Sub-wallets
                            </p>

                            <span className="text-xs text-gray-500">
                              {activeSubWallets.length}
                            </span>
                          </div>

                          <div className="space-y-3">
                            {activeSubWallets.map((subWallet) => (
                              <div
                                key={subWallet.id}
                                className="flex items-center justify-between gap-3"
                              >
                                <div>
                                  <p className="text-sm font-medium text-[#20231F]">
                                    {subWallet.name}
                                  </p>

                                  <p className="text-xs text-gray-500">
                                    Allocated amount
                                  </p>
                                </div>

                                <p className="text-sm font-medium text-[#20231F]">
                                  {formatCurrency(
                                    subWallet.allocationAmount
                                  )}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* View details indicator */}
                      <div className="mt-5 flex items-center justify-between border-t border-[#E7E7E2] pt-4">
                        <span className="text-xs font-medium text-gray-500 group-hover:text-[#20231F]">
                          View wallet details
                        </span>

                        <span className="text-sm text-[#20231F] transition-transform group-hover:translate-x-1">
                          →
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* Transaction Drawer */}
      <TransactionDrawer
        isOpen={isTransactionDrawerOpen}
        onClose={() => setIsTransactionDrawerOpen(false)}
        workspaceId={activeWorkspace?.id}
        wallets={wallets}
        onSuccess={fetchWallets}
      />

      <TransactionHistory workspaceId={activeWorkspace?.id} />
    </div>
  );
};

export default FinanceDashboard;
