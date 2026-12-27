-- CreateTable
CREATE TABLE "finance_sub_wallet_allocations" (
    "id" TEXT NOT NULL,
    "subWalletId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "changeAmount" DECIMAL(14,2) NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "finance_sub_wallet_allocations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "finance_sub_wallet_allocations_subWalletId_createdAt_idx" ON "finance_sub_wallet_allocations"("subWalletId", "createdAt");

-- CreateIndex
CREATE INDEX "finance_sub_wallet_allocations_createdById_idx" ON "finance_sub_wallet_allocations"("createdById");

-- AddForeignKey
ALTER TABLE "finance_sub_wallet_allocations" ADD CONSTRAINT "finance_sub_wallet_allocations_subWalletId_fkey" FOREIGN KEY ("subWalletId") REFERENCES "finance_sub_wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance_sub_wallet_allocations" ADD CONSTRAINT "finance_sub_wallet_allocations_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
