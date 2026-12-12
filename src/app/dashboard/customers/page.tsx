import type { Metadata } from "next";
import { Card, inputClass, secondaryButtonClass } from "@/components/ui";
import { requirePageAccess } from "@/lib/auth";
import { listCustomers } from "@/lib/customers";
import { getExtra } from "@/i18n/extra";
import { db } from "@/lib/db";
import { formatTotals } from "@/lib/money";
import { createPortal, saveNote } from "./actions";

export const metadata: Metadata = { title: "Müştərilər" };

export default async function Customers() {
  const profile = await requirePageAccess("invoices");
  const t = await getExtra();
  const [customers, notes, portals] = await Promise.all([
    listCustomers(profile.id),
    db.customerNote.findMany({ where: { profileId: profile.id } }),
    db.customerPortal.findMany({ where: { profileId: profile.id } }),
  ]);
  const portalOf = new Map(portals.map((p) => [p.customerKey, p.token]));
  const noteOf = new Map(notes.map((n) => [n.customerKey, n.note]));
  const totals = (t: Record<string, number>) => formatTotals(Object.entries(t).map(([currency, totalQepik]) => ({ currency, _sum: { totalQepik } })));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t.customers}</h1>
        {customers.length > 0 && (
          <a href="/api/customers/export" className={secondaryButtonClass}>{t.csv}</a>
        )}
      </div>
      {customers.length === 0 && <Card>{t.noCustomers}</Card>}
      {customers.map((c) => (
        <Card key={c.key}>
          <div className="flex flex-wrap justify-between gap-2">
            <div>
              <p className="font-semibold">{c.name}</p>
              <p className="text-sm text-gray-500">
                {c.phone ?? t.noPhone} · {c.invoices} {t.invoiceCount} · {t.last}: {c.last.toLocaleDateString("az-AZ")}
              </p>
            </div>
            <div className="text-right text-sm">
              <p className="text-green-700">{t.paid}: {totals(c.paid)}</p>
              {Object.keys(c.owed).length > 0 && <p className="text-red-600">{t.owed}: {totals(c.owed)}</p>}
            </div>
          </div>
          <form action={saveNote.bind(null, c.key)} className="mt-3 flex gap-2">
            <input name="note" defaultValue={noteOf.get(c.key) ?? ""} maxLength={500} placeholder={t.notePlaceholder} aria-label={t.notePlaceholder} className={inputClass} />
            <button className={secondaryButtonClass}>{t.save}</button>
          </form>
          {portalOf.has(c.key) ? (
            <a href={`/kabinet/${portalOf.get(c.key)}`} target="_blank" className="mt-2 inline-block text-sm text-[var(--brand)] hover:underline">
              {t.portal}
            </a>
          ) : (
            <form action={createPortal.bind(null, c.key)} className="mt-2">
              <button className="text-sm text-[var(--brand)] hover:underline">{t.createPortal}</button>
            </form>
          )}
        </Card>
      ))}
    </div>
  );
}
