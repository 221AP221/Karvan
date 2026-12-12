import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary, getLocale } from "@/i18n/server";
import { customerKey } from "@/lib/customers";
import { db } from "@/lib/db";
import { effectiveStatus } from "@/lib/invoice-status";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Kabinet", robots: { index: false, follow: false }, referrer: "no-referrer" };

const PACKAGE_LEFT = { az: "qalıb", en: "left", ru: "осталось", tr: "kaldı" };

/** Müştərinin bir satıcıdakı fakturaları və paketləri: giriş yalnız satıcının verdiyi gizli linklə. */
export default async function Portal({ params }: { params: Promise<{ token: string }> }) {
  const portal = await db.customerPortal.findUnique({ where: { token: (await params).token }, include: { profile: { select: { displayName: true } } } });
  if (!portal) notFound();
  const locale = (await getLocale()) as keyof typeof PACKAGE_LEFT;
  const t = getDictionary(locale).invoicePublic;
  const [invoices, packages] = await Promise.all([
    db.invoice.findMany({ where: { profileId: portal.profileId, status: { notIn: ["DRAFT", "CANCELLED"] } }, orderBy: { issuedAt: "desc" } }),
    db.sessionPackage.findMany({ where: { profileId: portal.profileId } }),
  ]);
  const mine = <T extends { customerName: string; customerPhone: string | null }>(rows: T[]) => rows.filter((r) => customerKey(r.customerName, r.customerPhone) === portal.customerKey);

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 text-gray-900">
        <h1 className="text-xl font-bold">{portal.profile.displayName}</h1>
        {mine(packages).map((p) => (
          <p key={p.id} className="mt-3 rounded-xl bg-gray-50 p-3 text-sm">
            {p.title}: {PACKAGE_LEFT[locale] ?? PACKAGE_LEFT.az} <strong>{p.total - p.used}</strong> / {p.total}
          </p>
        ))}
        <ul className="mt-4 divide-y divide-gray-100 text-sm">
          {mine(invoices).map((i) => (
            <li key={i.id} className="flex justify-between gap-3 py-2.5">
              <a href={`/i/${i.publicId}`} className="text-[var(--brand)] underline">
                {i.number}
              </a>
              <span>{t.status[effectiveStatus(i)]}</span>
              <span className="font-medium">{formatMoney(i.totalQepik, i.currency)}</span>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
