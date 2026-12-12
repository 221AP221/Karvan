-- Müştəriyə avtomatik ödəniş xatırlatması (FR-BLD-04, FR-BLD-11).
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "autoRemind" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Invoice" ADD COLUMN IF NOT EXISTS "reminderStage" INTEGER NOT NULL DEFAULT 0;
