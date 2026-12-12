import type { Metadata } from "next";
import { ActionForm } from "@/components/ActionForm";
import { Fold } from "@/components/Fold";
import { Card, Field, inputClass, secondaryButtonClass } from "@/components/ui";
import { requirePageAccess } from "@/lib/auth";
import { getExtra } from "@/i18n/extra";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { addGiftCard, addOffer, addPackage, addRecurring, markSession, redeemGift, toggleRecurring } from "./actions";

export const metadata: Metadata = { title: "Alətlər" };

const day = (d: Date) => d.toLocaleDateString("az-AZ");

export default async function Tools() {
  const profile = await requirePageAccess("invoices");
  const t = await getExtra();
  const OFFER_STATUS: Record<string, string> = { SENT: t.offerSENT, ACCEPTED: t.offerACCEPTED, DECLINED: t.offerDECLINED };
  const where = { profileId: profile.id };
  const orderBy = { createdAt: "desc" as const };
  const [recurring, packages, offers, gifts] = await Promise.all([
    db.recurringInvoice.findMany({ where, orderBy }),
    db.sessionPackage.findMany({ where, orderBy }),
    db.offer.findMany({ where, orderBy, take: 100 }),
    db.giftCard.findMany({ where, orderBy, take: 100 }),
  ]);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const customer = (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label={t.customerName} name="customerName" required />
      <Field label={t.phoneOptional} name="customerPhone" placeholder="050 123 45 67" />
    </div>
  );

  return (
    <div className="flex flex-col gap-6 max-md:gap-3">
      <h1 className="text-2xl font-bold">{t.tools}</h1>

      <Card>
        <Fold
          summary={
            <>
              {t.recurring}
              {recurring.length > 0 && <span className="text-sm font-medium text-gray-400">{recurring.length}</span>}
            </>
          }
        >
        <h2 className="mb-4 font-semibold max-md:hidden">{t.recurring}</h2>
        <ul className="mb-4 flex flex-col gap-2 text-sm">
          {recurring.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {r.customerName} · {r.title} · {formatMoney(r.amountQepik, "AZN")} · {r.active ? `${t.next}: ${day(r.nextRunAt)}` : t.stopped}
              </span>
              <form action={toggleRecurring.bind(null, r.id, !r.active)}>
                <button className={secondaryButtonClass}>{r.active ? t.stop : t.resume}</button>
              </form>
            </li>
          ))}
        </ul>
        <ActionForm action={addRecurring} submitLabel={t.add} resetOnSuccess>
          {customer}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t.emailOptional} name="customerEmail" type="email" />
            <Field label={t.service} name="title" required />
            <Field label={t.amount} name="amountQepik" inputMode="decimal" required />
            <Field label={t.firstDate} name="firstDate" type="date" required />
          </div>
        </ActionForm>
        </Fold>
      </Card>

      <Card>
        <Fold
          summary={
            <>
              {t.packages}
              {packages.length > 0 && <span className="text-sm font-medium text-gray-400">{packages.length}</span>}
            </>
          }
        >
        <h2 className="mb-4 font-semibold max-md:hidden">{t.packages}</h2>
        <ul className="mb-4 flex flex-col gap-2 text-sm">
          {packages.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {p.customerName} · {p.title} · {t.remaining} <strong>{p.total - p.used}</strong> / {p.total}
              </span>
              <span className="flex gap-2">
                <form action={markSession.bind(null, p.id, 1)}>
                  <button className={secondaryButtonClass}>{t.held}</button>
                </form>
                <form action={markSession.bind(null, p.id, -1)}>
                  <button className={secondaryButtonClass}>{t.undo}</button>
                </form>
              </span>
            </li>
          ))}
        </ul>
        <ActionForm action={addPackage} submitLabel={t.createPackage} resetOnSuccess>
          {customer}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t.packageName} name="title" required />
            <Field label={t.sessionCount} name="total" type="number" min={1} max={200} required />
          </div>
          <label className="flex items-start gap-2 text-sm text-gray-700">
            <input type="checkbox" name="autoCount" className="mt-1" />
            {t.autoCount}
          </label>
        </ActionForm>
        </Fold>
      </Card>

      <Card>
        <Fold
          summary={
            <>
              {t.offers}
              {offers.length > 0 && <span className="text-sm font-medium text-gray-400">{offers.length}</span>}
            </>
          }
        >
        <h2 className="mb-4 font-semibold max-md:hidden">{t.offers}</h2>
        <ul className="mb-4 flex flex-col gap-2 text-sm">
          {offers.map((o) => (
            <li key={o.id}>
              {o.customerName} · {o.title} · {formatMoney(o.amountQepik, "AZN")} · <strong>{OFFER_STATUS[o.status]}</strong>
              {o.signedName ? ` (${o.signedName}, ${day(o.respondedAt!)})` : ""}
              <a href={`${appUrl}/teklif/${o.publicId}`} target="_blank" className="ml-2 text-[var(--brand)] hover:underline">
                {t.customerLink}
              </a>
            </li>
          ))}
        </ul>
        <ActionForm action={addOffer} submitLabel={t.createOffer} resetOnSuccess>
          {customer}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t.offerName} name="title" required />
            <Field label={t.amount} name="amountQepik" inputMode="decimal" required />
          </div>
          <label className="block text-sm font-medium text-gray-700">
            {t.terms}
            <textarea name="terms" rows={5} required className={inputClass} />
          </label>
        </ActionForm>
        </Fold>
      </Card>

      <Card>
        <Fold
          summary={
            <>
              {t.gifts}
              {gifts.length > 0 && <span className="text-sm font-medium text-gray-400">{gifts.length}</span>}
            </>
          }
        >
        <h2 className="mb-4 font-semibold max-md:hidden">{t.gifts}</h2>
        <p className="mb-3 text-sm text-gray-500">{t.giftNote}</p>
        <ul className="mb-4 flex flex-col gap-3 text-sm">
          {gifts.map((g) => (
            <li key={g.id}>
              <p>
                <strong className="tabular-nums">{g.code}</strong> · {g.buyerName} · {t.balance} {formatMoney(g.amountQepik - g.usedQepik, "AZN")} / {formatMoney(g.amountQepik, "AZN")}
              </p>
              {g.usedQepik < g.amountQepik && (
                <ActionForm action={redeemGift.bind(null, g.id)} submitLabel={t.use} resetOnSuccess>
                  <Field label={t.usedAmount} name="amount" inputMode="decimal" required />
                </ActionForm>
              )}
            </li>
          ))}
        </ul>
        <ActionForm action={addGiftCard} submitLabel={t.createGift} resetOnSuccess>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t.buyer} name="buyerName" required />
            <Field label={t.amount} name="amountQepik" inputMode="decimal" required />
          </div>
        </ActionForm>
        </Fold>
      </Card>
    </div>
  );
}
