"use server";

import { getTr } from "@/i18n/admin/server";
import type { NotificationChannel } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/admin";
import type { FormState } from "@/lib/forms";
import { CHANNEL_LABELS, channelReady } from "@/lib/notifications";
import { sendEmail } from "@/lib/notify";

/** FR-ADM-18 / FR-BLD-10: admin panelindən kanalın həqiqətən işlədiyini sınamaq üçün. */
export async function sendTestNotification(channel: NotificationChannel, _: FormState, __: FormData): Promise<FormState> {
  const tr = await getTr();
  const admin = await requireAdmin();
  if (!channelReady(channel)) return { error: tr("{0} provayderi hələ qoşulmayıb", CHANNEL_LABELS[channel]) };
  if (channel !== "EMAIL") return { error: tr("{0} üçün test göndərişi hələ dəstəklənmir", CHANNEL_LABELS[channel]) };
  if (!admin.email) return { error: tr("Admin hesabınızda e-poçt ünvanı yoxdur") };

  const sent = await sendEmail({
    to: admin.email,
    subject: "Karvan: test bildirişi",
    text: "Bu, admin paneldəki \"Test göndər\" düyməsi ilə göndərilən test bildirişidir. Bunu aldığınız üçün e-poçt kanalı işləkdir.",
  });
  return sent ? { ok: true } : { error: tr("Göndərilmədi — provayder cavab vermədi") };
}
