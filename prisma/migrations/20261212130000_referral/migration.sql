-- "Dəvət et, qazan": kim dəvət edib və mükafat nə vaxt verilib.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "referredById" TEXT,
ADD COLUMN IF NOT EXISTS "referralRewardedAt" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "User_referredById_idx" ON "User"("referredById");
