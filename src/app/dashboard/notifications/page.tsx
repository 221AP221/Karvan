import { Bell, Clock } from "lucide-react";
import type { Metadata } from "next";
import { requirePageAccess } from "@/lib/auth";
import { getDictionary, getLocale } from "@/i18n/server";
import { db } from "@/lib/db";
import { channelReady } from "@/lib/notifications";
import { NotifyQueue, NotifySettings, RecentList } from "./ui";

export const metadata: Metadata = { title: "Bildirişlər" };

export default async function NotificationsPage() {
  const profile = await requirePageAccess("notifications");
  const locale = await getLocale();
  const t = getDictionary(locale).panel.notifications;
  const [queue, recent] = await Promise.all([
    db.notification.findMany({ where: { profileId: profile.id, status: "QUEUED" }, orderBy: { createdAt: "desc" }, take: 50 }),
    db.notification.findMany({ where: { profileId: profile.id, status: { not: "QUEUED" } }, orderBy: { createdAt: "desc" }, take: 30 }),
  ]);

  const ready = { EMAIL: channelReady("EMAIL"), SMS: channelReady("SMS"), PUSH: channelReady("PUSH") };
  // Kanal və hadisə adları seçilmiş dildə
  const channelLabel = { EMAIL: t.chEMAIL, SMS: t.chSMS, PUSH: t.chPUSH };
  const eventLabel = { ORDER_NEW: t.evORDER_NEW, PAYMENT_CLAIMED: t.evPAYMENT_CLAIMED, PAYMENT_CONFIRMED: t.evPAYMENT_CONFIRMED, REVIEW_NEW: t.evREVIEW_NEW };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <p className="text-sm text-gray-500">{t.text}</p>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <NotifySettings
          mode={profile.notifyMode}
          channels={profile.notifyChannels}
          events={profile.notifyEvents}
          notifyEmail={profile.notifyEmail}
          notifyPhone={profile.notifyPhone}
          accountEmail={profile.user.email ?? ""}
          profilePhone={profile.phone ?? ""}
          ready={ready}
          labels={t}
          channelLabels={channelLabel}
          eventLabels={eventLabel}
        />

        <section className="rounded-2xl border border-gray-200 bg-white">
          <div className="flex items-center gap-1.5 px-4 pt-3.5 pb-0.5">
            <Bell size={15} className="text-gray-400" aria-hidden />
            <h2 className="text-sm font-semibold">{t.recent}</h2>
          </div>
          <RecentList
            labels={t}
            items={recent.map((n) => ({
              id: n.id,
              title: n.title,
              event: eventLabel[n.event],
              channel: channelLabel[n.channel],
              target: n.target,
              status: n.status,
              error: n.error,
              createdAt: n.createdAt.toISOString(),
            }))}
          />
        </section>
      </div>

      <section className="rounded-2xl border border-gray-200 bg-white">
        <div className="flex items-center gap-1.5 px-4 pt-3.5 pb-0.5">
          <Clock size={15} className="text-gray-400" aria-hidden />
          <h2 className="text-sm font-semibold">{t.queue}</h2>
          {queue.length > 0 && <span className="rounded-full bg-[var(--brand)]/10 px-1.5 py-0.5 text-xs font-medium text-[var(--brand)]">{queue.length}</span>}
        </div>
        <NotifyQueue
          labels={t}
          locale={locale}
          items={queue.map((n) => ({
            id: n.id,
            title: n.title,
            body: n.body,
            channel: channelLabel[n.channel],
            event: eventLabel[n.event],
            target: n.target,
            createdAt: n.createdAt.toISOString(),
          }))}
        />
      </section>
    </div>
  );
}
