-- Satıcının öz ödəniş linki (Payriff, m10, bank): pul platformadan keçmir (BRU-16).
ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "paymentLink" TEXT;
