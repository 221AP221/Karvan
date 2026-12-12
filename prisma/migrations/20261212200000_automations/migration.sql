-- Avtomatlaşdırmalar: xatırlatma/qəbz/xülasə nişanları və paketdən avtomatik çıxma.
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "claimedAt" TIMESTAMP(3),
ADD COLUMN IF NOT EXISTS "claimNudgedAt" TIMESTAMP(3),
ADD COLUMN IF NOT EXISTS "receiptEmailedAt" TIMESTAMP(3);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "nudgedAt" TIMESTAMP(3),
ADD COLUMN IF NOT EXISTS "reminderSentAt" TIMESTAMP(3),
ADD COLUMN IF NOT EXISTS "packageCountedAt" TIMESTAMP(3);
ALTER TABLE "SessionPackage" ADD COLUMN IF NOT EXISTS "autoCount" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "weeklySummary" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "weeklySummaryAt" TIMESTAMP(3);
ALTER TABLE "Subscription" ADD COLUMN IF NOT EXISTS "expiryNotifiedFor" TIMESTAMP(3);
