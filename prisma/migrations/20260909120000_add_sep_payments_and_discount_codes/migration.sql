CREATE TYPE "DiscountType" AS ENUM ('PERCENT', 'FIXED_RIAL');
CREATE TYPE "PaymentOrderStatus" AS ENUM ('PENDING', 'PAID');
CREATE TYPE "PaymentAttemptStatus" AS ENUM ('CREATED', 'REDIRECT_READY', 'CANCELED', 'FAILED', 'VERIFIED');
CREATE TYPE "PaymentSource" AS ENUM ('SEP', 'FREE_DISCOUNT');

CREATE TABLE "discount_codes" (
  "id" UUID NOT NULL,
  "code" VARCHAR(80) NOT NULL,
  "type" "DiscountType" NOT NULL,
  "value" BIGINT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "startsAt" TIMESTAMPTZ(3),
  "expiresAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "discount_codes_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "discount_codes_value_check" CHECK ("value" > 0),
  CONSTRAINT "discount_codes_percent_check" CHECK ("type" <> 'PERCENT' OR "value" <= 100),
  CONSTRAINT "discount_codes_dates_check" CHECK ("startsAt" IS NULL OR "expiresAt" IS NULL OR "startsAt" < "expiresAt")
);

CREATE TABLE "payment_orders" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "courseId" UUID NOT NULL,
  "placementApprovalRequestId" UUID NOT NULL,
  "status" "PaymentOrderStatus" NOT NULL DEFAULT 'PENDING',
  "originalAmountRial" BIGINT NOT NULL,
  "discountAmountRial" BIGINT NOT NULL DEFAULT 0,
  "payableAmountRial" BIGINT NOT NULL,
  "discountCodeId" UUID,
  "discountCodeSnapshot" VARCHAR(80),
  "paymentSource" "PaymentSource",
  "paidAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "payment_orders_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "payment_orders_amounts_check" CHECK ("originalAmountRial" > 0 AND "discountAmountRial" >= 0 AND "payableAmountRial" >= 0 AND "discountAmountRial" <= "originalAmountRial" AND "payableAmountRial" = "originalAmountRial" - "discountAmountRial")
);

CREATE TABLE "payment_attempts" (
  "id" UUID NOT NULL,
  "orderId" UUID NOT NULL,
  "provider" VARCHAR(20) NOT NULL DEFAULT 'SEP',
  "status" "PaymentAttemptStatus" NOT NULL DEFAULT 'CREATED',
  "originalAmountRial" BIGINT NOT NULL,
  "discountAmountRial" BIGINT NOT NULL,
  "payableAmountRial" BIGINT NOT NULL,
  "discountCodeId" UUID,
  "discountCodeSnapshot" VARCHAR(80),
  "resNum" VARCHAR(80) NOT NULL,
  "refNum" VARCHAR(160),
  "gatewayState" VARCHAR(80),
  "failureCategory" VARCHAR(80),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  "verifiedAt" TIMESTAMPTZ(3),
  "failedAt" TIMESTAMPTZ(3),
  CONSTRAINT "payment_attempts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "payment_attempts_amounts_check" CHECK ("originalAmountRial" > 0 AND "discountAmountRial" >= 0 AND "payableAmountRial" > 0 AND "payableAmountRial" = "originalAmountRial" - "discountAmountRial")
);

CREATE UNIQUE INDEX "discount_codes_code_key" ON "discount_codes"("code");
CREATE INDEX "discount_codes_active_idx" ON "discount_codes"("isActive");
CREATE UNIQUE INDEX "payment_orders_placementApprovalRequestId_key" ON "payment_orders"("placementApprovalRequestId");
CREATE INDEX "payment_orders_user_id_idx" ON "payment_orders"("userId");
CREATE INDEX "payment_orders_status_idx" ON "payment_orders"("status");
CREATE UNIQUE INDEX "payment_attempts_resNum_key" ON "payment_attempts"("resNum");
CREATE UNIQUE INDEX "payment_attempts_refNum_key" ON "payment_attempts"("refNum");
CREATE INDEX "payment_attempts_order_id_idx" ON "payment_attempts"("orderId");

ALTER TABLE "payment_orders" ADD CONSTRAINT "payment_orders_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payment_orders" ADD CONSTRAINT "payment_orders_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payment_orders" ADD CONSTRAINT "payment_orders_placementApprovalRequestId_fkey" FOREIGN KEY ("placementApprovalRequestId") REFERENCES "placement_approval_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payment_orders" ADD CONSTRAINT "payment_orders_discountCodeId_fkey" FOREIGN KEY ("discountCodeId") REFERENCES "discount_codes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payment_attempts" ADD CONSTRAINT "payment_attempts_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "payment_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payment_attempts" ADD CONSTRAINT "payment_attempts_discountCodeId_fkey" FOREIGN KEY ("discountCodeId") REFERENCES "discount_codes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "permissions" ("id", "key", "label", "createdAt", "updatedAt") VALUES
  (gen_random_uuid(), 'discount_codes.view', 'مشاهده کدهای تخفیف', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'discount_codes.edit', 'مدیریت کدهای تخفیف', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO UPDATE SET "label" = EXCLUDED."label", "updatedAt" = CURRENT_TIMESTAMP;

INSERT INTO "role_permissions" ("roleId", "permissionId", "grantedAt")
SELECT r."id", p."id", CURRENT_TIMESTAMP
FROM "roles" r CROSS JOIN "permissions" p
WHERE r."key" IN ('administrator', 'super_administrator')
  AND p."key" IN ('discount_codes.view', 'discount_codes.edit')
ON CONFLICT ("roleId", "permissionId") DO NOTHING;
