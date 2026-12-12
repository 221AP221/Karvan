import type { Metadata } from "next";
import { Card } from "@/components/ui";
import { requirePageAccess } from "@/lib/auth";
import { getExtra } from "@/i18n/extra";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { monthlyTurnover, POS_THRESHOLD_QEPIK, quarterAverage } from "@/lib/turnover";

export const metadata: Metadata = { title: "Dövriyyə" };

export default async function Turnover() {
  const profile = await requirePageAccess("analytics");
  const t = await getExtra();
  const now = new Date();
  const invoices = await db.invoice.findMany({
    where: { profileId: profile.id, status: "PAID", currency: "AZN", paidAt: { gte: new Date(now.getFullYear(), now.getMonth() - 11, 1) } },
    select: { totalQepik: true, paidAt: true },
  });
  const months = monthlyTurnover(invoices, now);
  const average = quarterAverage(months, now);
  const share = Math.min(100, Math.round((average / POS_THRESHOLD_QEPIK) * 100));

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">{t.turnover}</h1>
      <Card title={t.quarterAverage}>
        <p className="text-2xl font-bold tabular-nums">{formatMoney(average, "AZN")}</p>
        <div className="mt-3 h-2 rounded-full bg-gray-100">
          <div className={`h-2 rounded-full ${share >= 80 ? "bg-red-500" : "bg-[var(--brand)]"}`} style={{ width: `${share}%` }} />
        </div>
        <p className="mt-2 text-sm text-gray-600">
          {t.ofThreshold.replace("{limit}", formatMoney(POS_THRESHOLD_QEPIK, "AZN")).replace("{share}", String(share))} {share >= 100 ? t.overThreshold : ""}
        </p>
        <p className="mt-2 text-xs text-gray-400">
          {t.turnoverNote}
        </p>
      </Card>
      <Card title={t.last12}>
        <ul className="divide-y divide-gray-100 text-sm">
          {months.map((m) => (
            <li key={m.month} className="flex justify-between py-2">
              <span className="tabular-nums">{m.month}</span>
              <span className="font-medium tabular-nums">{formatMoney(m.qepik, "AZN")}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
