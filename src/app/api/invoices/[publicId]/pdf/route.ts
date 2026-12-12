import { getPublicInvoice, invoiceUrl } from "@/lib/invoices";
import { renderInvoicePdf } from "@/lib/pdf/InvoiceDocument";
import { PLAN_LIMITS } from "@/lib/plans";
import { LIMITS, limitByIp, tooMany } from "@/lib/rate-limit";

export async function GET(_: Request, { params }: { params: Promise<{ publicId: string }> }) {
  const limit = await limitByIp("invoice-pdf", LIMITS.invoicePdf.max, LIMITS.invoicePdf.windowMs);
  if (!limit.ok) return tooMany(limit);

  const invoice = await getPublicInvoice((await params).publicId);
  if (!invoice) return new Response("Tapılmadı", { status: 404 });

  const { profile } = invoice;
  const plan = profile.user.subscription?.plan ?? "FREE";
  const pdf = await renderInvoicePdf({
    number: invoice.number,
    issuedAt: invoice.issuedAt,
    dueAt: invoice.dueAt,
    seller: profile,
    customer: { name: invoice.customerName, phone: invoice.customerPhone },
    items: invoice.items,
    totalQepik: invoice.totalQepik,
    currency: invoice.currency,
    note: invoice.note,
    url: invoiceUrl(invoice.publicId),
    primaryColor: (profile.theme as { primary?: string } | null)?.primary ?? "#D6127E",
    showBranding: PLAN_LIMITS[plan].branding,
  });

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${invoice.number}.pdf"`,
      // Faktura müştəri adı/qiyməti daşıyır: paylaşılan keşlərdə (CDN, proxy) saxlanmasın
      "Cache-Control": "private, no-store",
    },
  });
}
