"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sendTelegram, telegramLink, telegramReady } from "@/lib/telegram";
import { sendEmail } from "@/lib/notify";
import { channelReady } from "@/lib/notifications";
import { sendPush } from "@/lib/push";
import { limitByIp } from "@/lib/rate-limit";
import type { NotificationChannel, NotificationEvent, NotifyMode } from "@/generated/prisma/client";
import { logActivity } from "@/lib/activity";
import { requirePermission, requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import type { FormState } from "@/lib/forms";
import { deliver } from "@/lib/notifications";
import { normalizePhone } from "@/lib/phone";

const CHANNELS: NotificationChannel[] = ["EMAIL", "SMS", "PUSH", "TELEGRAM"];
const EVENTS: NotificationEvent[] = ["ORDER_NEW", "PAYMENT_CLAIMED", "PAYMENT_CONFIRMED", "REVIEW_NEW"];

export async function saveNotifySettings(_: FormState, form: FormData): Promise<FormState> {
  const profile = await requirePermission("notifications");
  const mode = (String(form.get("mode")) === "MANUAL" ? "MANUAL" : "AUTO") as NotifyMode;
  const channels = form.getAll("channels").map(String).filter((c): c is NotificationChannel => CHANNELS.includes(c as NotificationChannel));
  const events = form.getAll("events").map(String).filter((e): e is NotificationEvent => EVENTS.includes(e as NotificationEvent));
  const email = String(form.get("notifyEmail") ?? "").trim();
  const phoneInput = String(form.get("notifyPhone") ?? "").trim();

  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "E-poçt düzgün deyil" };
  const phone = phoneInput ? normalizePhone(phoneInput) : null;
  if (phoneInput && phone === null) return { error: "Telefon nömrəsi düzgün deyil" };

  await db.profile.update({
    where: { id: profile.id },
    data: {
      notifyMode: mode,
      notifyChannels: channels,
      notifyEvents: events,
      notifyEmail: email || null,
      notifyPhone: phone,
    },
  });
  await logActivity({
    userId: profile.userId,
    email: profile.user.email,
    profileId: profile.id,
    actor: profile.actor,
    action: "notify_settings",
    details: `${mode} · ${channels.join(",") || "kanal yoxdur"}`,
  });
  revalidatePath("/dashboard/notifications");
  return { ok: true };
}

/** Növbədəki bildirişi əl ilə göndərir. */
export async function sendNotification(_: FormState, form: FormData): Promise<FormState> {
  const profile = await requirePermission("notifications");
  const id = String(form.get("id") ?? "");
  const owned = await db.notification.findFirst({ where: { id, profileId: profile.id }, select: { id: true } });
  if (!owned) return { error: "Bildiriş tapılmadı" };

  const result = await deliver(owned.id);
  await logActivity({ userId: profile.userId, email: profile.user.email, profileId: profile.id, actor: profile.actor, action: "notify_sent", details: id });
  revalidatePath("/dashboard/notifications");
  return result.ok ? { ok: true } : { error: result.reason };
}

/** Növbədəki bütün bildirişləri göndərir. */
export async function sendAllQueued(): Promise<FormState> {
  const profile = await requirePermission("notifications");
  const queued = await db.notification.findMany({
    where: { profileId: profile.id, status: "QUEUED" },
    select: { id: true },
    take: 50,
  });
  let sent = 0;
  for (const n of queued) {
    const result = await deliver(n.id);
    if (result.ok) sent++;
  }
  revalidatePath("/dashboard/notifications");
  if (queued.length === 0) return { error: "Növbədə bildiriş yoxdur" };
  return sent > 0 ? { ok: true } : { error: "Heç biri göndərilmədi — kanal hazırda bağlıdır" };
}

/** Növbədəki bildirişi siyahıdan çıxarır. */
export async function dismissNotification(_: FormState, form: FormData): Promise<FormState> {
  const profile = await requirePermission("notifications");
  const id = String(form.get("id") ?? "");
  await db.notification.deleteMany({ where: { id, profileId: profile.id } });
  revalidatePath("/dashboard/notifications");
  return { ok: true };
}

export async function setAutoRemind(enabled: boolean) {
  const profile = await requirePermission("notifications");
  await db.profile.update({ where: { id: profile.id }, data: { autoRemind: enabled } });
  revalidatePath("/dashboard/notifications");
}

export async function connectTelegram() {
  const profile = await requirePermission("notifications");
  if (!telegramReady()) return;
  const code = randomBytes(18).toString("base64url");
  await db.profile.update({ where: { id: profile.id }, data: { telegramLinkCode: code } });
  redirect(telegramLink(code));
}

export async function disconnectTelegram() {
  const profile = await requirePermission("notifications");
  await db.profile.update({ where: { id: profile.id }, data: { telegramChatId: null, telegramLinkCode: null } });
  revalidatePath("/dashboard/notifications");
}

/** Seçilmiş kanala satıcının öz ünvanına sınaq bildirişi (FR-BLD-10). */
export async function sendChannelTest(channel: "EMAIL" | "PUSH" | "TELEGRAM"): Promise<{ ok: boolean }> {
  const profile = await requirePermission("notifications");
  if (!channelReady(channel) || !(await limitByIp("notify-test", 5, 10 * 60_000)).ok) return { ok: false };
  const text = "Karvan: bu, sınaq bildirişidir.";
  if (channel === "PUSH") return { ok: await sendPush(profile.id, { title: "Karvan", body: text, linkPath: "/dashboard/notifications" }) };
  if (channel === "TELEGRAM") return { ok: profile.telegramChatId ? await sendTelegram(profile.telegramChatId, text) : false };
  const to = profile.notifyEmail ?? profile.user.email;
  return { ok: to ? await sendEmail({ to, subject: "Karvan: sınaq", text }) : false };
}

export async function setWeeklySummary(enabled: boolean) {
  const profile = await requirePermission("notifications");
  await db.profile.update({ where: { id: profile.id }, data: { weeklySummary: enabled } });
  revalidatePath("/dashboard/notifications");
}
