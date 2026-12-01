-- Rezervasiya ayarları Profildən Xidmətə köçürülür (FR-REZ-12): hər xidmətin öz iş günü/saatı/buferi
-- ola bilsin deyə. IF NOT EXISTS / DO bloku: miqrasiya yarımçıq kəsilib yenidən işlədiləndə
-- "already exists" xətası ilə dayanmasın deyə.

-- AlterTable: Service-ə Profildəki ilə eyni defolt dəyərlərlə əlavə olunur
ALTER TABLE "Service" ADD COLUMN IF NOT EXISTS "bookingEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "bufferMin" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "travelBufferMin" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "workDays" TEXT NOT NULL DEFAULT '1,2,3,4,5',
ADD COLUMN IF NOT EXISTS "workStart" TEXT NOT NULL DEFAULT '09:00',
ADD COLUMN IF NOT EXISTS "workEnd" TEXT NOT NULL DEFAULT '18:00';

-- AlterTable: xarici kanaldan gələn müştərini satıcının özü əlavə etdiyi bron (FR-REZ-12)
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "addedBySeller" BOOLEAN NOT NULL DEFAULT false;

-- Data migration: köhnə profil-səviyyəli ayarlar hər aktiv xidmətə bir dəfəlik köçürülür —
-- heç nə itmir, sadəcə hər xidmət indi öz sətrində saxlayır. Profildəki sütunlar hələ varsa
-- (ilk işləmə) onlardan oxunur; artıq silinibsə bu UPDATE sükutla heç nə etmir.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Profile' AND column_name = 'bookingEnabled') THEN
    UPDATE "Service" s SET
      "bookingEnabled" = p."bookingEnabled",
      "bufferMin" = p."bufferMin",
      "travelBufferMin" = p."travelBufferMin",
      "workDays" = p."workDays",
      "workStart" = p."workStart",
      "workEnd" = p."workEnd"
    FROM "Profile" p
    WHERE p.id = s."profileId";
  END IF;
END $$;

-- AlterTable: köhnə profil-səviyyəli sütunlar artıq işlənmir
ALTER TABLE "Profile" DROP COLUMN IF EXISTS "bookingEnabled",
DROP COLUMN IF EXISTS "bufferMin",
DROP COLUMN IF EXISTS "travelBufferMin",
DROP COLUMN IF EXISTS "workDays",
DROP COLUMN IF EXISTS "workStart",
DROP COLUMN IF EXISTS "workEnd";
