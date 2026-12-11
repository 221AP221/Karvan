import { db } from "@/lib/db";

/**
 * NFR-PRV-05: hesab təmizləməsindən (inactivity.ts) kənarda, lazım olmayan
 * məlumatları saxlama müddəti bitəndə silir. Hər çağırış öz axınıdır, biri
 * xəta versə digərləri işləməyə davam edir.
 */

const DAY = 86_400_000;

// Analitika hesabatı 365 günlük dövrü göstərir; bir qədər artıq saxlanılır ki, sərhəddə olan
// sorğular kəsilməsin.
const ANALYTICS_RETENTION_DAYS = 400;
// Göndərilmiş/uğursuz bildiriş növbədə qalmağa ehtiyac duymur, panel tarixçəsi üçün bir müddət saxlanılır.
const NOTIFICATION_RETENTION_DAYS = 180;

export async function runRetentionCleanup() {
  const now = Date.now();
  const result = { expiredSessions: 0, oldAnalyticsEvents: 0, oldNotifications: 0, errors: [] as string[] };

  try {
    const sessions = await db.session.deleteMany({ where: { expiresAt: { lt: new Date(now) } } });
    result.expiredSessions = sessions.count;
  } catch (error) {
    result.errors.push(`sessions: ${(error as Error).message}`);
  }

  try {
    const events = await db.profileEvent.deleteMany({ where: { createdAt: { lt: new Date(now - ANALYTICS_RETENTION_DAYS * DAY) } } });
    result.oldAnalyticsEvents = events.count;
  } catch (error) {
    result.errors.push(`analytics: ${(error as Error).message}`);
  }

  try {
    const notifications = await db.notification.deleteMany({
      where: { status: { in: ["SENT", "FAILED", "SKIPPED"] }, createdAt: { lt: new Date(now - NOTIFICATION_RETENTION_DAYS * DAY) } },
    });
    result.oldNotifications = notifications.count;
  } catch (error) {
    result.errors.push(`notifications: ${(error as Error).message}`);
  }

  return result;
}
