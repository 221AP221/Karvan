import { db } from "@/lib/db";
import { createInvoice } from "@/lib/invoices";

export function nextMonth(date: Date) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + 1);
  return next;
}

/** Vaxtı çatmış təkrarlanan fakturaları yaradır (cron ilə çağırılır). */
export async function runRecurring(now = new Date()) {
  const result = { created: 0, failed: 0 };
  const due = await db.recurringInvoice.findMany({ where: { active: true, nextRunAt: { lte: now }, profile: { user: { blockedAt: null } } }, take: 500 });
  for (const r of due) {
    // Atomik "tutma": paralel iki cron eyni ay üçün iki faktura yaratmasın
    const claimed = await db.recurringInvoice.updateMany({ where: { id: r.id, nextRunAt: r.nextRunAt }, data: { nextRunAt: nextMonth(r.nextRunAt) } });
    if (claimed.count === 0) continue;
    try {
      await createInvoice({
        profileId: r.profileId,
        customerName: r.customerName,
        customerPhone: r.customerPhone,
        customerEmail: r.customerEmail,
        items: [{ title: r.title, quantity: 1, unitQepik: r.amountQepik }],
        currency: "AZN",
        dueAt: new Date(now.getTime() + 7 * 86_400_000),
        note: null,
        onLimit: "draft",
      });
      result.created += 1;
    } catch (error) {
      console.error("təkrarlanan faktura", error);
      await db.recurringInvoice.update({ where: { id: r.id }, data: { nextRunAt: r.nextRunAt } });
      result.failed += 1;
    }
  }
  return result;
}
