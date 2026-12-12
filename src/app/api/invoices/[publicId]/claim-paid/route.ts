import { NextResponse } from "next/server";
import { logActivity } from "@/lib/activity";
import { db } from "@/lib/db";
import { MAX_UPLOAD_BYTES, sniffImageType } from "@/lib/media";
import { notify } from "@/lib/notifications";
import { LIMITS, limitByIp, tooMany } from "@/lib/rate-limit";

// Müştəri "Ödədim" basır; status satıcı təsdiqləyənə qədər CLAIMED_PAID qalır.
export async function POST(request: Request, { params }: { params: Promise<{ publicId: string }> }) {
  const limit = await limitByIp("claim-paid", LIMITS.claimPaid.max, LIMITS.claimPaid.windowMs);
  if (!limit.ok) return tooMany(limit);

  // Qəbz könüllüdür; status dəyişməzdən əvvəl yoxlanılır ki, pis fayl yarımçıq nəticə verməsin
  const file = (await request.formData().catch(() => null))?.get("receipt");
  let receipt: { mime: string; data: Uint8Array<ArrayBuffer> } | null = null;
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "Şəkil 3 MB-dan böyük olmamalıdır" }, { status: 413 });
    const data = new Uint8Array(await file.arrayBuffer());
    const mime = sniffImageType(data);
    if (!mime) return NextResponse.json({ error: "Yalnız JPG, PNG və ya WebP şəkil yükləyin" }, { status: 415 });
    receipt = { mime, data };
  }

  const { count } = await db.invoice.updateMany({
    where: { publicId: (await params).publicId, status: { in: ["SENT", "VIEWED", "OVERDUE"] } },
    data: { status: "CLAIMED_PAID", claimedAt: new Date(), claimNudgedAt: null },
  });
  if (count === 0) return NextResponse.json({ error: "Bu faktura üçün əməliyyat mümkün deyil" }, { status: 409 });
  const invoice = await db.invoice.findUnique({
    where: { publicId: (await params).publicId },
    select: { id: true, number: true, customerName: true, profile: { select: { id: true, userId: true, user: { select: { email: true } } } } },
  });
  if (invoice) {
    if (receipt) await db.paymentReceipt.upsert({ where: { invoiceId: invoice.id }, create: { invoiceId: invoice.id, ...receipt }, update: receipt });
    await logActivity({ userId: invoice.profile.userId, email: invoice.profile.user.email, action: "invoice_claimed", details: `${invoice.number} · ${invoice.customerName}` });
    await notify({
      profileId: invoice.profile.id,
      event: "PAYMENT_CLAIMED",
      title: `Ödəniş bildirişi: ${invoice.number}`,
      body: `${invoice.customerName} ${invoice.number} nömrəli faktura üzrə “Ödədim” düyməsini basdı. Bank hesabınızı yoxlayıb təsdiqləyin.`,
      linkPath: "/dashboard/invoices",
      entityId: invoice.id,
    });
  }
  return NextResponse.json({ ok: true });
}
