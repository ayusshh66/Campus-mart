-- CreateTable
CREATE TABLE "PaymentPlan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "buyRequestId" TEXT NOT NULL,
    "inventoryId" TEXT NOT NULL,
    "reservationKey" TEXT,
    "buyerProductCampusKey" TEXT,
    "totalPaise" INTEGER NOT NULL,
    "advancePaise" INTEGER NOT NULL,
    "balancePaise" INTEGER NOT NULL,
    "advancePercent" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "expiresAt" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RESERVED',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PaymentPlan_buyRequestId_fkey" FOREIGN KEY ("buyRequestId") REFERENCES "buy_requests" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CheckoutOrder" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "planId" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "orderId" TEXT,
    "amountPaise" INTEGER NOT NULL,
    CONSTRAINT "CheckoutOrder_planId_fkey" FOREIGN KEY ("planId") REFERENCES "PaymentPlan" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PaymentAttempt" (
    "paymentId" TEXT NOT NULL PRIMARY KEY,
    "checkoutId" TEXT NOT NULL,
    "amountPaise" INTEGER NOT NULL,
    "currency" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "acceptedCheckoutId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PaymentAttempt_checkoutId_fkey" FOREIGN KEY ("checkoutId") REFERENCES "CheckoutOrder" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PaymentRefund" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "paymentId" TEXT NOT NULL,
    "refundId" TEXT,
    "amountPaise" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'REQUESTED',
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PaymentRefund_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "PaymentAttempt" ("paymentId") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PaymentWebhookEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventType" TEXT NOT NULL,
    "processedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "PaymentPlan_buyRequestId_key" ON "PaymentPlan"("buyRequestId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentPlan_reservationKey_key" ON "PaymentPlan"("reservationKey");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentPlan_buyerProductCampusKey_key" ON "PaymentPlan"("buyerProductCampusKey");

-- CreateIndex
CREATE INDEX "PaymentPlan_status_expiresAt_idx" ON "PaymentPlan"("status", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "CheckoutOrder_orderId_key" ON "CheckoutOrder"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "CheckoutOrder_planId_stage_key" ON "CheckoutOrder"("planId", "stage");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentAttempt_acceptedCheckoutId_key" ON "PaymentAttempt"("acceptedCheckoutId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentRefund_paymentId_key" ON "PaymentRefund"("paymentId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentRefund_refundId_key" ON "PaymentRefund"("refundId");
