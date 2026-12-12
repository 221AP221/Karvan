-- "Şəxsiyyəti yoxlanıb" nişanı abunə nişanından ayrıdır.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "identityVerifiedAt" TIMESTAMP(3);
