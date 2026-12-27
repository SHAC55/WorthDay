
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";

import {
  createTransaction,
  getSubWallets,
  getCategories,
  createCategory,
} from "../../../services/finance.service.js";

const today = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .split("T")[0];
};

const TransactionDrawer = ({
  isOpen,
  onClose,
  workspaceId,
  wallets = [],
  onSuccess,
}) => {
  const [type, setType] = useState("EXPENSE");
  const [amount, setAmount] = useState("");
  const [walletId, setWalletId] = useState("");
  const [subWalletId, setSubWalletId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [note, setNote] = useState("");
  const [transactionDate, setTransactionDate] = useState(today());

  const [subWallets, setSubWallets] = useState([]);
  const [categories, setCategories] = useState([]);

  const [isLoadingSubWallets, setIsLoadingSubWallets] = useState(false);
  const [isLoadingCategories, setIsLoadingCategories] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);

  // Reset form when drawer opens.
  useEffect(() => {
    if (!isOpen) return;

    setType("EXPENSE");
    setAmount("");
    setWalletId(wallets[0]?.id || "");
    setSubWalletId("");
    setCategoryId("");
    setNote("");
    setTransactionDate(today());
    setShowNewCategory(false);
    setNewCategoryName("");
  }, [isOpen, wallets]);

  // Lock background scrolling and support Escape key.
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;

    const handleEscape = (event) => {
      if (event.key === "Escape" && !isSubmitting) {
        onClose?.();
      }
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, isSubmitting, onClose]);

  // Load sub-wallets.
  useEffect(() => {
    if (!isOpen || !workspaceId || !walletId) {
      setSubWallets([]);
      return;
    }

    let cancelled = false;

    const loadSubWallets = async () => {
      try {
        setIsLoadingSubWallets(true);

        const response = await getSubWallets(workspaceId, walletId);
        const data = response?.data?.data;

        if (!cancelled) {
          setSubWallets(
            Array.isArray(data)
              ? data.filter((item) => item.isActive)
              : []
          );
        }
      } catch (error) {
        if (!cancelled) {
          setSubWallets([]);
          toast.error(
            error?.response?.data?.message ||
              "Unable to load sub-wallets."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingSubWallets(false);
        }
      }
    };

    loadSubWallets();

    return () => {
      cancelled = true;
    };
  }, [isOpen, workspaceId, walletId]);

  // Load categories based on transaction type.
  useEffect(() => {
    if (!isOpen || !workspaceId) return;

    let cancelled = false;

    const loadCategories = async () => {
      try {
        setIsLoadingCategories(true);
        setCategoryId("");

        const response = await getCategories(workspaceId, type);
        const data = response?.data?.data;

        if (!cancelled) {
          setCategories(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        if (!cancelled) {
          setCategories([]);
          toast.error(
            error?.response?.data?.message ||
              "Unable to load categories."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingCategories(false);
        }
      }
    };

    loadCategories();

    return () => {
      cancelled = true;
    };
  }, [isOpen, workspaceId, type]);

  const handleTypeChange = (nextType) => {
    setType(nextType);
    setCategoryId("");
    setShowNewCategory(false);
    setNewCategoryName("");
  };

  const handleWalletChange = (nextWalletId) => {
    setWalletId(nextWalletId);
    setSubWalletId("");
  };

  // Create category.
  const handleCreateCategory = async () => {
    const name = newCategoryName.trim();

    if (!name) {
      toast.error("Enter a category name.");
      return;
    }

    try {
      setIsCreatingCategory(true);

      const response = await createCategory(workspaceId, {
        name,
        type,
      });

      const createdCategory = response?.data?.data;

      if (!createdCategory?.id) {
        throw new Error("No category ID returned by server.");
      }

      setCategories((current) => {
        const exists = current.some(
          (category) => category.id === createdCategory.id
        );

        return exists
          ? current
          : [...current, createdCategory].sort((a, b) =>
              a.name.localeCompare(b.name)
            );
      });

      setCategoryId(createdCategory.id);
      setNewCategoryName("");
      setShowNewCategory(false);

      toast.success("Category created.");
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to create category."
      );
    } finally {
      setIsCreatingCategory(false);
    }
  };

  // Submit transaction.
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!workspaceId) {
      toast.error("Select a workspace first.");
      return;
    }

    if (!walletId) {
      toast.error("Select a wallet.");
      return;
    }

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error("Enter a valid amount greater than zero.");
      return;
    }

    if (!transactionDate) {
      toast.error("Select a transaction date.");
      return;
    }

    const payload = {
  type,
  walletId,
  amount: amount.trim(),
  subWalletId: subWalletId || null,
  categoryId: categoryId || null,
  note: note.trim() || undefined,
  transactionDate: `${transactionDate}T12:00:00.000Z`,
};

    try {
      setIsSubmitting(true);

      await createTransaction(workspaceId, payload);

      toast.success(
        type === "INCOME"
          ? "Income added successfully."
          : "Expense added successfully."
      );

      onClose?.();
      await onSuccess?.();
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "Unable to save this transaction."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const inputClass =
    "mt-1.5 w-full min-w-0 rounded-xl border border-[#E7E7E2] bg-white px-3.5 py-3 text-sm text-[#20231F] outline-none transition focus:border-[#20231F]";

  const labelClass = "text-sm font-medium text-[#20231F]";

  return createPortal(
    <div className="fixed inset-0 z-[99999] overflow-hidden">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close transaction drawer"
        onClick={() => {
          if (!isSubmitting) onClose?.();
        }}
        className="absolute inset-0 z-0 bg-black/30"
      />

      {/* Responsive drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-drawer-title"
        className="
          absolute inset-x-0 bottom-0 top-auto z-10
          flex h-[85dvh] max-h-[720px] min-h-0
          w-full flex-col overflow-hidden
          rounded-t-2xl bg-[#F7F7F4] shadow-2xl

          sm:inset-y-0 sm:left-auto sm:right-0 sm:top-0
          sm:h-full sm:max-h-none sm:w-[420px]
          sm:max-w-[440px] sm:rounded-none
        "
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#E7E7E2] bg-white px-5 py-4 sm:px-6 sm:py-5">
          <div className="min-w-0">
            <h2
              id="transaction-drawer-title"
              className="text-lg font-semibold text-[#20231F]"
            >
              Add transaction
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Record money coming in or going out.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!isSubmitting) onClose?.();
            }}
            aria-label="Close"
            className="ml-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xl text-gray-500 transition hover:bg-[#F7F7F4] hover:text-[#20231F]"
          >
            ×
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          {/* Scrollable content */}
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6 sm:py-6">
            {/* Transaction type */}
            <div>
              <label className={labelClass}>
                Transaction type
              </label>

              <div className="mt-2 grid grid-cols-2 rounded-xl border border-[#E7E7E2] bg-white p-1">
                <button
                  type="button"
                  onClick={() => handleTypeChange("EXPENSE")}
                  className={`min-w-0 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                    type === "EXPENSE"
                      ? "bg-[#20231F] text-white"
                      : "text-gray-500 hover:bg-[#F7F7F4]"
                  }`}
                >
                  Expense
                </button>

                <button
                  type="button"
                  onClick={() => handleTypeChange("INCOME")}
                  className={`min-w-0 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                    type === "INCOME"
                      ? "bg-[#20231F] text-white"
                      : "text-gray-500 hover:bg-[#F7F7F4]"
                  }`}
                >
                  Income
                </button>
              </div>
            </div>

            {/* Amount */}
            <div>
              <label htmlFor="transaction-amount" className={labelClass}>
                Amount
              </label>

              <div className="relative mt-1.5">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg text-gray-500">
                  ₹
                </span>

                <input
                  id="transaction-amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  inputMode="decimal"
                  required
                  placeholder="0.00"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  className="w-full rounded-xl border border-[#E7E7E2] bg-white py-3.5 pl-9 pr-4 text-xl font-semibold text-[#20231F] outline-none focus:border-[#20231F]"
                />
              </div>
            </div>

            {/* Main wallet */}
            <div>
              <label htmlFor="transaction-wallet" className={labelClass}>
                Main wallet
              </label>

              <select
                id="transaction-wallet"
                required
                value={walletId}
                onChange={(event) =>
                  handleWalletChange(event.target.value)
                }
                className={inputClass}
              >
                <option value="">Select wallet</option>

                {wallets.map((wallet) => (
                  <option key={wallet.id} value={wallet.id}>
                    {wallet.name} — {wallet.type}
                  </option>
                ))}
              </select>

              {wallets.length === 0 && (
                <p className="mt-2 text-xs text-gray-500">
                  Create a wallet before adding a transaction.
                </p>
              )}
            </div>

            {/* Sub-wallet */}
            <div>
              <label
                htmlFor="transaction-subwallet"
                className={labelClass}
              >
                Where should this transaction be recorded?
              </label>

              <select
                id="transaction-subwallet"
                value={subWalletId}
                onChange={(event) =>
                  setSubWalletId(event.target.value)
                }
                disabled={!walletId || isLoadingSubWallets}
                className={inputClass}
              >
                <option value="">
                  Global / Unallocated balance
                </option>

                {subWallets.map((subWallet) => (
                  <option key={subWallet.id} value={subWallet.id}>
                    {subWallet.name}
                  </option>
                ))}
              </select>

              <p className="mt-1.5 text-xs text-gray-500">
                {isLoadingSubWallets
                  ? "Loading sub-wallets..."
                  : "Choose a sub-wallet or use the global balance."}
              </p>
            </div>

            {/* Category */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="transaction-category"
                  className={labelClass}
                >
                  Category{" "}
                  <span className="font-normal text-gray-400">
                    (optional)
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() =>
                    setShowNewCategory((current) => !current)
                  }
                  className="text-xs font-semibold text-[#20231F] underline underline-offset-4"
                >
                  {showNewCategory
                    ? "Choose existing"
                    : "+ Create category"}
                </button>
              </div>

              {showNewCategory ? (
                <div className="mt-2 flex min-w-0 gap-2">
                  <input
                    type="text"
                    maxLength={80}
                    placeholder="Category name"
                    value={newCategoryName}
                    onChange={(event) =>
                      setNewCategoryName(event.target.value)
                    }
                    className={`${inputClass} flex-1`}
                  />

                  <button
                    type="button"
                    disabled={isCreatingCategory}
                    onClick={handleCreateCategory}
                    className="mt-1.5 shrink-0 rounded-xl bg-[#F4E45A] px-4 text-sm font-semibold text-[#20231F] disabled:opacity-50"
                  >
                    {isCreatingCategory ? "..." : "Add"}
                  </button>
                </div>
              ) : (
                <select
                  id="transaction-category"
                  value={categoryId}
                  onChange={(event) =>
                    setCategoryId(event.target.value)
                  }
                  disabled={isLoadingCategories}
                  className={inputClass}
                >
                  <option value="">
                    {isLoadingCategories
                      ? "Loading categories..."
                      : "No category"}
                  </option>

                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Date */}
            <div>
              <label htmlFor="transaction-date" className={labelClass}>
                Transaction date
              </label>

              <input
                id="transaction-date"
                type="date"
                required
                max={today()}
                value={transactionDate}
                onChange={(event) =>
                  setTransactionDate(event.target.value)
                }
                className={inputClass}
              />
            </div>

            {/* Note */}
            <div>
              <label htmlFor="transaction-note" className={labelClass}>
                Note{" "}
                <span className="font-normal text-gray-400">
                  (optional)
                </span>
              </label>

              <textarea
                id="transaction-note"
                rows={3}
                maxLength={500}
                placeholder="Add a description..."
                value={note}
                onChange={(event) => setNote(event.target.value)}
                className={`${inputClass} resize-none`}
              />
            </div>
          </div>

          {/* Fixed footer */}
          <div className="flex shrink-0 gap-3 border-t border-[#E7E7E2] bg-white px-5 py-3 pb-[calc(12px+env(safe-area-inset-bottom))] sm:px-6 sm:py-4">
            <button
              type="button"
              onClick={() => {
                if (!isSubmitting) onClose?.();
              }}
              disabled={isSubmitting}
              className="min-w-0 flex-1 rounded-xl border border-[#E7E7E2] px-3 py-3 text-sm font-semibold text-[#20231F] transition hover:bg-[#F7F7F4] disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting || !wallets.length}
              className="min-w-0 flex-1 rounded-xl bg-[#F4E45A] px-3 py-3 text-sm font-semibold text-[#20231F] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting
                ? "Saving..."
                : type === "INCOME"
                  ? "Save income"
                  : "Save expense"}
            </button>
          </div>
        </form>
      </aside>
    </div>,
    document.body
  );
};

export default TransactionDrawer;
