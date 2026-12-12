import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/StatusBadge";
import { Card, buttonClass, secondaryButtonClass } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { effectiveStatus } from "@/lib/invoice-status";
import { invoiceUrl } from "@/lib/invoices";
import { formatMoney } from "@/lib/money";
import { invoiceShareText, whatsappShareLink } from "@/lib/notify";
import { depositState, insideCancelWindow } from "@/lib/deposit";
import { cancelInvoice, deleteInvoice, markDepositPaid, markInvoicePaid, reopenInvoice, sendDraftInvoiceAction } from "../../actions";
import { CopyLink, DeleteInvoice, ReminderDraft } from "./client";

const date = (d: Date) => d.toLocaleDateString("az-AZ", { day: "2-digit", month: "2-digit", year: "numeric" });

export default async function InvoiceDetail({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireProfile();
  const invoice = await db.invoice.findFirst({
    where: { id: (await params).id, profileId: profile.id },
    include: { items: { orderBy: { position: "asc" } }, payments: { orderBy: { createdAt: "desc" } }, receipt: { select: { createdAt: true } }, order: { select: { createdAt: true, scheduledAt: true } } },
  });
  if (!invoice) notFound();

  const deposit = depositState(invoice, invoice.payments);
  const noRefund = insideCancelWindow(invoice.order?.scheduledAt ?? null, invoice.cancelWindowHours);

  const status = effectiveStatus(invoice);
  const url = invoiceUrl(invoice.publicId);
  const open = !["PAID", "CANCELLED"].includes(invoice.status);
  const shareText = invoiceShareText({
    sellerName: profile.displayName,
    number: invoice.number,
    amount: formatMoney(invoice.totalQepik, invoice.currency),
    url,
  });

  const amount = formatMoney(invoice.totalQepik, invoice.currency);
  const due = invoice.dueAt ? ` Son ödəniş tarixi: ${date(invoice.dueAt)}.` : "";
  const reminders = {
    friendly: `Salam, ${invoice.customerName}! Kiçik bir xatırlatma: ${invoice.number} nömrəli faktura (${amount}) hələ açıqdır.${due} Faktura: ${url}`,
    neutral: `Salam, ${invoice.customerName}. ${invoice.number} nömrəli faktura üzrə ${amount} ödəniş gözlənilir.${due} Faktura: ${url}`,
    firm: `${invoice.customerName}, ${invoice.number} nömrəli faktura üzrə ${amount} ödənilməyib.${due} Zəhmət olmasa ödənişi edib “Ödədim” düyməsini basın: ${url}`,
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tabular-nums">{invoice.number}</h1>
          <StatusBadge status={status} />
        </div>
      </div>

      {invoice.status === "DRAFT" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm text-amber-900">
            Bu ay faktura limitiniz dolduğu üçün faktura qaralama olaraq saxlanılıb — silinməyib. Plan yüksəldikdə və ya yeni ay başlayanda göndərə bilərsiniz.
          </p>
          <div className="flex gap-2">
            <form action={sendDraftInvoiceAction.bind(null, invoice.id)}>
              <button className={buttonClass}>Göndərməyə cəhd et</button>
            </form>
            <Link href="/dashboard/settings" className={secondaryButtonClass}>Planı yüksəlt</Link>
          </div>
        </div>
      )}

      {deposit && !deposit.fullyPaid && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4">
          <div className="text-sm">
            <p className="font-semibold">
              {deposit.depositPaid ? "Beh alınıb" : "Beh gözlənilir"} ·{" "}
              <span className="tabular-nums">
                {formatMoney(deposit.paid, invoice.currency)} / {formatMoney(deposit.required, invoice.currency)}
              </span>
            </p>
            <p className="mt-0.5 text-gray-600">
              {deposit.depositPaid
                ? `Rezervasiya təsdiqlənib. Qalıq: ${formatMoney(deposit.remaining, invoice.currency)}.`
                : "Beh ödənilənə qədər rezervasiya təsdiqlənmiş sayılmır."}
              {invoice.cancelWindowHours ? ` Ləğv pəncərəsi: ${invoice.cancelWindowHours} saat${noRefund ? " — artıq keçib, beh qaytarılmır" : ""}.` : ""}
            </p>
          </div>
          {!deposit.depositPaid && (
            <form action={markDepositPaid.bind(null, invoice.id)}>
              <button className={buttonClass}>Beh alındı</button>
            </form>
          )}
        </div>
      )}

      {invoice.status === "CLAIMED_PAID" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4">
          <p className="text-sm text-blue-900">Müştəri ödədiyini bildirib. Hesabınızı yoxlayıb təsdiqləyin.</p>
          <div className="flex gap-2">
            <form action={markInvoicePaid.bind(null, invoice.id)}>
              <button className={buttonClass}>Pul gəlib, təsdiqlə</button>
            </form>
            <form action={reopenInvoice.bind(null, invoice.id)}>
              <button className={secondaryButtonClass}>Gəlməyib</button>
            </form>
          </div>
        </div>
      )}

      {invoice.receipt && (
        <a href={`/api/receipts/${invoice.id}`} target="_blank" className="text-sm text-[var(--brand)] hover:underline">
          Müştərinin qəbz şəklinə bax ({date(invoice.receipt.createdAt)}) ↗
        </a>
      )}

      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <Card>
          <div className="mb-4 grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500">Müştəri</p>
              <p className="font-medium">{invoice.customerName}</p>
              {invoice.customerPhone && <p className="text-gray-600">{invoice.customerPhone}</p>}
              {invoice.order ? (
                <p className="mt-1 text-xs text-gray-500">Sifariş tarixi: {date(invoice.order.createdAt)}</p>
              ) : (
                <p className="mt-1 text-xs text-gray-400">Appdə qeydiyyatda deyil</p>
              )}
            </div>
            <div className="text-right">
              <p className="text-gray-500">Tarix</p>
              <p>{date(invoice.issuedAt)}</p>
              {invoice.dueAt && <p className="text-gray-600">Son ödəniş: {date(invoice.dueAt)}</p>}
            </div>
          </div>
          <ul className="divide-y divide-gray-100 border-y border-gray-100 text-sm">
            {invoice.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3 py-2">
                <span>{item.title} × {item.quantity}</span>
                <span>{formatMoney(item.quantity * item.unitQepik, invoice.currency)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex justify-between text-lg font-semibold">
            <span>Ümumi</span>
            <span>{formatMoney(invoice.totalQepik, invoice.currency)}</span>
          </p>
          {invoice.note && <p className="mt-3 text-sm text-gray-600">{invoice.note}</p>}
          {invoice.paidAt && <p className="mt-3 text-sm text-green-700">Ödənilib: {date(invoice.paidAt)}</p>}
        </Card>

        <div className="flex flex-col gap-4">
          {invoice.status !== "DRAFT" && (
            <Card title="Göndər">
              <div className="flex flex-col gap-2">
                {invoice.customerPhone && (
                  <a href={whatsappShareLink(invoice.customerPhone, shareText)} target="_blank" rel="noopener noreferrer" className={buttonClass}>
                    WhatsApp ilə göndər
                  </a>
                )}
                <CopyLink url={url} />
                <a href={`/api/invoices/${invoice.publicId}/pdf`} target="_blank" className={secondaryButtonClass}>PDF-ə bax</a>
                <a href={url} target="_blank" className="text-center text-sm text-gray-500 hover:underline">Müştəri səhifəsi ↗</a>
              </div>
            </Card>
          )}

          {open && (
            <Card title="Xatırlatma">
              <ReminderDraft invoiceId={invoice.id} phone={invoice.customerPhone} templates={reminders} />
            </Card>
          )}

          {open && (
            <div className="flex flex-col gap-2">
              {invoice.status !== "CLAIMED_PAID" && (
                <form action={markInvoicePaid.bind(null, invoice.id)}>
                  <button className={`${secondaryButtonClass} w-full`}>Ödənildi kimi qeyd et</button>
                </form>
              )}
              <form action={cancelInvoice.bind(null, invoice.id)}>
                <button className="w-full rounded-full px-4 py-2 text-sm text-red-600 hover:bg-red-50">Fakturanı ləğv et</button>
              </form>
            </div>
          )}

          <DeleteInvoice action={deleteInvoice.bind(null, invoice.id)} number={invoice.number} paid={invoice.status === "PAID"} />
        </div>
      </div>
    </div>
  );
}
