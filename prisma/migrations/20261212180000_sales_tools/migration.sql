-- Təkrarlanan faktura, dərs paketi, təklif/müqavilə, hədiyyə sertifikatı, müştəri kabineti, mühasib, Telegram.
ALTER TYPE "TeamRole" ADD VALUE IF NOT EXISTS 'ACCOUNTANT';
ALTER TYPE "NotificationChannel" ADD VALUE IF NOT EXISTS 'TELEGRAM';
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "telegramChatId" TEXT,
ADD COLUMN IF NOT EXISTS "telegramLinkCode" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "Profile_telegramLinkCode_key" ON "Profile"("telegramLinkCode");

CREATE TABLE IF NOT EXISTS "RecurringInvoice" (
  "id" TEXT NOT NULL,
  "profileId" TEXT NOT NULL,
  "customerName" TEXT NOT NULL,
  "customerPhone" TEXT,
  "customerEmail" TEXT,
  "title" TEXT NOT NULL,
  "amountQepik" INTEGER NOT NULL,
  "nextRunAt" TIMESTAMP(3) NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RecurringInvoice_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "RecurringInvoice_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "RecurringInvoice_active_nextRunAt_idx" ON "RecurringInvoice"("active", "nextRunAt");

CREATE TABLE IF NOT EXISTS "SessionPackage" (
  "id" TEXT NOT NULL,
  "profileId" TEXT NOT NULL,
  "customerName" TEXT NOT NULL,
  "customerPhone" TEXT,
  "title" TEXT NOT NULL,
  "total" INTEGER NOT NULL,
  "used" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SessionPackage_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SessionPackage_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "Offer" (
  "id" TEXT NOT NULL,
  "publicId" TEXT NOT NULL,
  "profileId" TEXT NOT NULL,
  "customerName" TEXT NOT NULL,
  "customerPhone" TEXT,
  "title" TEXT NOT NULL,
  "terms" TEXT NOT NULL,
  "amountQepik" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'SENT',
  "signedName" TEXT,
  "respondedAt" TIMESTAMP(3),
  "invoiceId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Offer_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Offer_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "Offer_publicId_key" ON "Offer"("publicId");

CREATE TABLE IF NOT EXISTS "GiftCard" (
  "id" TEXT NOT NULL,
  "profileId" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "buyerName" TEXT NOT NULL,
  "amountQepik" INTEGER NOT NULL,
  "usedQepik" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GiftCard_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "GiftCard_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "GiftCard_code_key" ON "GiftCard"("code");

CREATE TABLE IF NOT EXISTS "CustomerPortal" (
  "token" TEXT NOT NULL,
  "profileId" TEXT NOT NULL,
  "customerKey" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CustomerPortal_pkey" PRIMARY KEY ("token"),
  CONSTRAINT "CustomerPortal_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "CustomerPortal_profileId_customerKey_key" ON "CustomerPortal"("profileId", "customerKey");
