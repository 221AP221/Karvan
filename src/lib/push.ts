import * as webpush from "web-push";
import { db } from "@/lib/db";

/** Veb push provayderinin texniki hazırlığı (FR-BLD-09, IR-03). */
export function pushReady() {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

let configured = false;
function configure() {
  if (configured) return;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:hello@karvan.az",
    process.env.VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  configured = true;
}

/**
 * Profilin bütün push abunəliklərinə bildiriş göndərir. Köhnəlmiş/ləğv edilmiş
 * abunəlik (410/404) sakitcə silinir — xəta əsas əməliyyatı dayandırmır (NFR-REL-03).
 */
export async function sendPush(profileId: string, payload: { title: string; body: string; linkPath?: string }) {
  if (!pushReady()) return false;
  configure();

  const subs = await db.pushSubscription.findMany({ where: { profileId } });
  if (subs.length === 0) return false;

  let anySent = false;
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({ title: payload.title, body: payload.body, linkPath: payload.linkPath }),
        );
        anySent = true;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await db.pushSubscription.delete({ where: { id: sub.id } }).catch(() => {});
        } else {
          console.error("push göndərilmədi", error);
        }
      }
    }),
  );
  return anySent;
}
