"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { createInvoice } from "@/lib/invoices";
import { LIMITS, limitByIp } from "@/lib/rate-limit";

export async function respondToOffer(publicId: string, form: FormData) {
  if (!(await limitByIp("offer", LIMITS.claimPaid.max, LIMITS.claimPaid.windowMs)).ok) return;
  const accept = form.get("answer") === "accept";
  const signedName = String(form.get("signedName") ?? "").trim().slice(0, 100);
  if (accept && (signedName.length < 2 || form.get("agree") !== "on")) return;

  const offer = await db.offer.findUnique({ where: { publicId } });
  if (!offer) return;
  // Atomik "tutma": təklifə yalnız bir dəfə cavab verilir
  const claimed = await db.offer.updateMany({
    where: { id: offer.id, status: "SENT" },
    data: { status: accept ? "ACCEPTED" : "DECLINED", signedName: accept ? signedName : null, respondedAt: new Date() },
  });
  if (!claimed.count) return;
  if (accept) {
    try {
      const invoice = await createInvoice({
        profileId: offer.profileId,
        customerName: offer.customerName,
        customerPhone: offer.customerPhone,
        customerEmail: null,
        items: [{ title: offer.title, quantity: 1, unitQepik: offer.amountQepik }],
        currency: "AZN",
        dueAt: new Date(Date.now() + 7 * 86_400_000),
        note: null,
        onLimit: "draft",
      });
      await db.offer.update({ where: { id: offer.id }, data: { invoiceId: invoice.id } });
    } catch (error) {
      await db.offer.update({ where: { id: offer.id }, data: { status: "SENT", signedName: null, respondedAt: null } });
      throw error;
    }
  }
  revalidatePath(`/teklif/${publicId}`);
}
