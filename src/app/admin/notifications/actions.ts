"use server";

import type { NotificationChannel } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/admin";
import type { FormState } from "@/lib/forms";
import { CHANNEL_LABELS, channelReady } from "@/lib/notifications";
import { sendEmail } from "@/lib/notify";

/** FR-ADM-18 / FR-BLD-10: admin panelindən kanalın həqiqətən işlədiyini sınamaq üçün. */
export async function sendTestNotification(channel: NotificationChannel, _: FormState, __: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  if (!channelReady(channel)) return { error: `${CHANNEL_LABELS[channel]} provayderi hələ qoşulmayıb` };
  if (channel !== "EMAIL") return { error: `${CHANNEL_LABELS[channel]} üçün test göndərişi hələ dəstəklənmir` };
  if (!admin.email) return { error: "Admin hesabınızda e-poçt ünvanı yoxdur" };

  const sent = await sendEmail({
    to: admin.email,
    subject: "Karvan: test bildirişi",
    text: "Bu, admin paneldəki \"Test göndər\" düyməsi ilə göndərilən test bildirişidir. Bunu aldığınız üçün e-poçt kanalı işləkdir.",
  });
  return sent ? { ok: true } : { error: "Göndərilmədi — provayder cavab vermədi" };
}
