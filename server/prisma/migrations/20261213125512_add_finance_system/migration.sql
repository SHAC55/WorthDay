-- CreateEnum
CREATE TYPE "FinanceWalletType" AS ENUM ('BANK', 'CASH', 'OTHER');

-- CreateEnum
CREATE TYPE "FinanceTransactionType" AS ENUM ('INCOME', 'EXPENSE', 'TRANSFER');

-- CreateEnum
CREATE TYPE "FinanceCategoryType" AS ENUM ('INCOME', 'EXPENSE');

-- CreateTable
CREATE TABLE "finance_wallets" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "FinanceWalletType" NOT NULL,
    "openingBalance" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "minimumBalance" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "globalMinimumBalance" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "finance_wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finance_sub_wallets" (
    "id" TEXT NOT NULL,
    "walletId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "allocationAmount" DECIMAL(14,2) NOT NULL,
    "minimumBalance" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "finance_sub_wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finance_categories" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "FinanceCategoryType" NOT NULL,
    "icon" TEXT,
    "color" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "finance_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finance_transactions" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "walletId" TEXT,
    "subWalletId" TEXT,
    "categoryId" TEXT,
    "createdById" TEXT NOT NULL,
    "type" "FinanceTransactionType" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "transferFromWalletId" TEXT,
    "transferToWalletId" TEXT,
    "counterpartyName" TEXT,
    "note" TEXT,
    "transactionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "finance_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "finance_wallets_workspaceId_idx" ON "finance_wallets"("workspaceId");

-- CreateIndex
CREATE INDEX "finance_sub_wallets_walletId_idx" ON "finance_sub_wallets"("walletId");

-- CreateIndex
CREATE UNIQUE INDEX "finance_sub_wallets_walletId_name_key" ON "finance_sub_wallets"("walletId", "name");

-- CreateIndex
CREATE INDEX "finance_categories_workspaceId_idx" ON "finance_categories"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "finance_categories_workspaceId_name_type_key" ON "finance_categories"("workspaceId", "name", "type");

-- CreateIndex
CREATE INDEX "finance_transactions_workspaceId_transactionDate_idx" ON "finance_transactions"("workspaceId", "transactionDate");

-- CreateIndex
CREATE INDEX "finance_transactions_walletId_transactionDate_idx" ON "finance_transactions"("walletId", "transactionDate");

-- CreateIndex
CREATE INDEX "finance_transactions_subWalletId_transactionDate_idx" ON "finance_transactions"("subWalletId", "transactionDate");

-- CreateIndex
CREATE INDEX "finance_transactions_categoryId_idx" ON "finance_transactions"("categoryId");

-- CreateIndex
CREATE INDEX "finance_transactions_transferFromWalletId_idx" ON "finance_transactions"("transferFromWalletId");

-- CreateIndex
CREATE INDEX "finance_transactions_transferToWalletId_idx" ON "finance_transactions"("transferToWalletId");

-- CreateIndex
CREATE INDEX "finance_transactions_createdById_idx" ON "finance_transactions"("createdById");

-- AddForeignKey
ALTER TABLE "finance_wallets" ADD CONSTRAINT "finance_wallets_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance_sub_wallets" ADD CONSTRAINT "finance_sub_wallets_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "finance_wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance_categories" ADD CONSTRAINT "finance_categories_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "finance_wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_subWalletId_fkey" FOREIGN KEY ("subWalletId") REFERENCES "finance_sub_wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "finance_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_transferFromWalletId_fkey" FOREIGN KEY ("transferFromWalletId") REFERENCES "finance_wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_transferToWalletId_fkey" FOREIGN KEY ("transferToWalletId") REFERENCES "finance_wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
