import { db } from "@/lib/db";
import { invoiceUrl } from "@/lib/invoices";
import { formatMoney } from "@/lib/money";
import { sendEmail } from "@/lib/notify";

const DAY = 86_400_000;
// Son ödəniş tarixinə nisbətən günlər: 1 gün qabaq, 1 gün sonra, 7 gün sonra
const OFFSETS = [-1, 1, 7];

/** Bu an üçün çatmalı olan mərhələ (1..3); 0 = hələ tezdir. Buraxılan mərhələlər təkrar göndərilmir. */
export function reminderStage(dueAt: Date, now = new Date()) {
  return OFFSETS.filter((offset) => now.getTime() >= dueAt.getTime() + offset * DAY).length;
}

/** Satıcı açıbsa, e-poçtu olan müştəriyə xatırlatma göndərir (cron ilə çağırılır). */
export async function runReminders(now = new Date()) {
  const result = { sent: 0, failed: 0 };
  const invoices = await db.invoice.findMany({
    where: {
      status: { in: ["SENT", "VIEWED", "OVERDUE"] },
      customerEmail: { not: null },
      dueAt: { not: null, lte: new Date(now.getTime() + DAY), gte: new Date(now.getTime() - 30 * DAY) },
      reminderStage: { lt: OFFSETS.length },
      profile: { autoRemind: true, user: { blockedAt: null } },
    },
    include: { profile: { select: { displayName: true } } },
    take: 500,
  });

  for (const i of invoices) {
    const stage = reminderStage(i.dueAt!, now);
    if (stage <= i.reminderStage) continue;
    // Atomik "tutma": paralel iki cron eyni məktubu iki dəfə göndərməsin
    const claimed = await db.invoice.updateMany({ where: { id: i.id, reminderStage: i.reminderStage }, data: { reminderStage: stage } });
    if (claimed.count === 0) continue;
    const sent = await sendEmail({
      to: i.customerEmail!,
      subject: `Ödəniş xatırlatması: ${i.number}`,
      text:
        `Salam, ${i.customerName}!\n\n${i.profile.displayName} tərəfindən göndərilən ${i.number} nömrəli faktura ` +
        `(${formatMoney(i.totalQepik, i.currency)}) hələ açıqdır. Son ödəniş tarixi: ${i.dueAt!.toLocaleDateString("az-AZ")}.\n\n` +
        `Faktura: ${invoiceUrl(i.publicId)}\n\nArtıq ödəmisinizsə, fakturadakı “Ödədim” düyməsini basın.`,
    });
    if (sent) result.sent += 1;
    else {
      // Göndərilmədi: növbəti cron yenidən cəhd etsin
      await db.invoice.update({ where: { id: i.id }, data: { reminderStage: i.reminderStage } });
      result.failed += 1;
    }
  }
  return result;
}
