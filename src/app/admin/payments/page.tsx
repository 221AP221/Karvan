import { T } from "@/i18n/admin/client";
import { getTr } from "@/i18n/admin/server";
import { CircleDollarSign, Clock, CreditCard, Download, TrendingUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FilterBar } from "@/components/FilterBar";
import type { BillingStatus, Prisma } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/admin";
import { paymentsWhere } from "@/lib/admin-queries";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { PLAN_NAMES } from "@/lib/plans";
import { type SearchParams, param } from "@/lib/search-params";
import { confirmBillingPayment, rejectBillingPayment } from "../actions";
import { Badge, Kpi, Pager, PageTitle, card, dateTime, hrefWith, td, th } from "../ui";

export const metadata: Metadata = { title: "Ödənişlər" };

const PAGE = 40;
const STATUS: Record<BillingStatus, { label: string; tone: "warning" | "info" | "success" | "danger" | "neutral" }> = {
  PENDING: { label: "Gözləyir", tone: "warning" },
  PAID: { label: "Ödənilib", tone: "info" },
  ACTIVATED: { label: "Aktivləşdi", tone: "success" },
  REJECTED: { label: "Rədd edildi", tone: "danger" },
  FAILED: { label: "Alınmadı", tone: "neutral" },
};

export default async function AdminPayments({ searchParams }: { searchParams: SearchParams }) {
  const tr = await getTr();
  await requireAdmin();
  const sp = await searchParams;
  const q = param(sp, "q");
  const status = param(sp, "status");
  const page = Math.max(1, Number(param(sp, "page")) || 1);
  const where: Prisma.SubscriptionPaymentWhereInput = paymentsWhere({ q, status });
  const d30 = new Date(Date.now() - 30 * 86_400_000);
  const [total, rows, pending, revenue30, revenueAll, activeSubs] = await Promise.all([
    db.subscriptionPayment.count({ where }),
    db.subscriptionPayment.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE, include: { user: { select: { id: true, email: true, profile: { select: { displayName: true } } } } } }),
    db.subscriptionPayment.count({ where: { status: "PENDING", method: "BANK_TRANSFER" } }),
    db.subscriptionPayment.aggregate({ where: { status: "ACTIVATED", activatedAt: { gte: d30 } }, _sum: { amountQepik: true } }),
    db.subscriptionPayment.aggregate({ where: { status: "ACTIVATED" }, _sum: { amountQepik: true } }),
    db.subscription.count({ where: { plan: { not: "FREE" }, currentPeriodEnd: { gt: new Date() } } }),
  ]);

  return (
    <div>
      <PageTitle title={tr("Ödənişlər")} text={tr("Karvan abunəlikləri: kart ödənişləri gateway təsdiqi ilə avtomatik aktivləşir, bank köçürmələrini burada təsdiqləyin")}>
        <a href={hrefWith("/api/admin/export", { ...sp, type: "payments" }, { page: null })} className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium hover:border-gray-500">
          <Download size={15} aria-hidden />{" "}<T>Excel-ə ixrac</T></a>
      </PageTitle>
      <div className="mb-4 grid grid-cols-2 gap-x-8 gap-y-6 lg:grid-cols-4">
        <Kpi icon={Clock} label={tr("Təsdiq gözləyir")} value={String(pending)} href="/admin/payments?status=PENDING" />
        <Kpi icon={CircleDollarSign} label={tr("Gəlir (30 gün)")} value={formatMoney(revenue30._sum.amountQepik ?? 0, "AZN")} />
        <Kpi icon={TrendingUp} label={tr("Ümumi gəlir")} value={formatMoney(revenueAll._sum.amountQepik ?? 0, "AZN")} />
        <Kpi icon={CreditCard} label={tr("Ödənişli abunə")} value={String(activeSubs)} hint={tr("Müddəti bitməmiş")} />
      </div>
      <FilterBar labels={{ all: tr("hamısı"), results: tr("{n} nəticə"), clear: tr("Təmizlə") }}
        total={total}
        fields={[
          { type: "search", name: "q", placeholder: tr("Ödəniş kodu (KRV-...) və ya e-poçt...") },
          { type: "select", name: "status", label: "Status", options: [{ value: "", label: tr("Status: hamısı") }, ...Object.entries(STATUS).map(([value, s]) => ({ value, label: tr(s.label) }))] },
        ]}
      />
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className={th}><T>Kod</T></th>
              <th className={th}><T>Satıcı</T></th>
              <th className={th}><T>Tarif</T></th>
              <th className={th}><T>Üsul</T></th>
              <th className={`${th} text-right`}><T>Məbləğ</T></th>
              <th className={th}><T>Status</T></th>
              <th className={`${th} text-right`}><T>Tarix</T></th>
              <th className={th} />
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {rows.map((p) => (
              <tr key={p.id} className={`border-t border-gray-100 ${p.status === "PENDING" ? "bg-amber-50/40" : ""}`}>
                <td className={`${td} tabular-nums text-xs`}>{p.reference}</td>
                <td className={td}>
                  <Link href={`/admin/users/${p.user.id}`} className="hover:underline">{p.user.profile?.displayName ?? p.user.email}</Link>
                  <span className="block text-xs text-gray-500">{p.user.email}</span>
                </td>
                <td className={td}>{tr(PLAN_NAMES[p.plan])} · {p.months === 12 ? "illik" : tr("aylıq")}</td>
                <td className={td}>{p.method === "CARD" ? `Kart${p.provider ? ` · ${p.provider}` : ""}` : tr("Köçürmə")}{p.provider === "sandbox" && <span className="ml-1 text-xs text-sky-700"><T>(test)</T></span>}</td>
                <td className={`${td} text-right font-medium`}>{formatMoney(p.amountQepik, "AZN")}</td>
                <td className={td}><Badge tone={STATUS[p.status].tone}>{tr(STATUS[p.status].label)}</Badge></td>
                <td className={`${td} text-right text-xs text-gray-500`}>{dateTime(p.createdAt)}</td>
                <td className={`${td} text-right`}>
                  {p.status === "PENDING" && p.method === "BANK_TRANSFER" && (
                    <div className="flex justify-end gap-1.5">
                      <form action={confirmBillingPayment.bind(null, p.id)}>
                        <button className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"><T>Təsdiqlə</T></button>
                      </form>
                      <form action={rejectBillingPayment.bind(null, p.id)}>
                        <button className="rounded-lg px-3 py-1.5 text-xs font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-50"><T>Rədd et</T></button>
                      </form>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="p-8 text-center text-sm text-gray-500"><T>Ödəniş yoxdur.</T></p>}
      </div>
      <Pager page={page} pages={Math.ceil(total / PAGE)} href={(n) => hrefWith("/admin/payments", sp, { page: n > 1 ? String(n) : null })} />
    </div>
  );
}
