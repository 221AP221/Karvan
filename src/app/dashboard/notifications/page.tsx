import type { Metadata } from "next";
import { requirePageAccess } from "@/lib/auth";
import { getDictionary, getLocale } from "@/i18n/server";
import { db } from "@/lib/db";
import { channelReady } from "@/lib/notifications";
import { getExtra } from "@/i18n/extra";
import { AutoRemind } from "./AutoRemind";
import { Telegram } from "./Telegram";
import { TestSend } from "./TestSend";
import { NotificationsPanel } from "./ui";

export const metadata: Metadata = { title: "Bildirişlər" };

export default async function NotificationsPage() {
  const profile = await requirePageAccess("notifications");
  const locale = await getLocale();
  const t = getDictionary(locale).panel.notifications;
  // Növbədə olan və göndərilmiş/uğursuz bildirişlər tək lentdə göstərilir (bax: ui.tsx)
  const notifications = await db.notification.findMany({
    where: { profileId: profile.id },
    orderBy: { createdAt: "desc" },
    take: 80,
  });

  const ready = { EMAIL: channelReady("EMAIL"), SMS: channelReady("SMS"), PUSH: channelReady("PUSH"), TELEGRAM: channelReady("TELEGRAM") };
  // Kanal və hadisə adları seçilmiş dildə
  const channelLabel = { EMAIL: t.chEMAIL, SMS: t.chSMS, PUSH: t.chPUSH, TELEGRAM: t.chTELEGRAM };
  const eventLabel = { ORDER_NEW: t.evORDER_NEW, PAYMENT_CLAIMED: t.evPAYMENT_CLAIMED, PAYMENT_CONFIRMED: t.evPAYMENT_CONFIRMED, REVIEW_NEW: t.evREVIEW_NEW };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <p className="text-sm text-gray-500">{t.text}</p>
      </div>

      <AutoRemind enabled={profile.autoRemind} emailReady={ready.EMAIL} weekly={profile.weeklySummary} />

      {ready.TELEGRAM && <Telegram connected={Boolean(profile.telegramChatId)} />}

      <TestSend t={await getExtra()} channels={(["EMAIL", "PUSH", "TELEGRAM"] as const).filter((c) => ready[c])} />

      <NotificationsPanel
        labels={t}
        items={notifications.map((n) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          channel: channelLabel[n.channel],
          event: eventLabel[n.event],
          target: n.target,
          status: n.status,
          error: n.error,
          createdAt: n.createdAt.toISOString(),
        }))}
        settings={{
          mode: profile.notifyMode,
          channels: profile.notifyChannels,
          events: profile.notifyEvents,
          notifyEmail: profile.notifyEmail,
          notifyPhone: profile.notifyPhone,
          accountEmail: profile.user.email ?? "",
          profilePhone: profile.phone ?? "",
          ready,
          channelLabels: channelLabel,
          eventLabels: eventLabel,
        }}
      />
    </div>
  );
}
