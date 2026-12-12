import { T } from "@/i18n/admin/client";
import { getTr } from "@/i18n/admin/server";
import Link from "next/link";
import { BarChart } from "@/app/dashboard/analytics/charts";
import { niceTop } from "@/lib/analytics-report";
import { ACTIVITY_LABELS } from "@/lib/activity";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { PLAN_NAMES, PLAN_PRICES, startOfMonth } from "@/lib/plans";
import { Kpi, PageTitle, PlanBadge, Section, date, dateTime } from "./ui";

const DAY = 86_400_000;
const PLANS = ["FREE", "PRO", "PRO_MAX"] as const;

function totals(rows: { currency: string; _sum: { totalQepik: number | null } }[]) {
  const parts = rows.filter((r) => r._sum.totalQepik).map((r) => formatMoney(r._sum.totalQepik!, r.currency));
  return parts.length ? parts.join(" + ") : formatMoney(0, "AZN");
}

export default async function AdminOverview() {
  const tr = await getTr();
  await requireAdmin();
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const d30 = new Date(today.getTime() - 29 * DAY);
  const d60 = new Date(d30.getTime() - 30 * DAY);

  const [users, newUsers, prevUsers, blocked, activeSellers, plans, gmv, orders30, invoices30, views30, blockedServices, claimed, signups, top, recent, teamSellers, notifFailed7d, aiRequests30] = await Promise.all([
    db.user.count({ where: { role: "USER" } }),
    db.user.count({ where: { role: "USER", createdAt: { gte: d30 } } }),
    db.user.count({ where: { role: "USER", createdAt: { gte: d60, lt: d30 } } }),
    db.user.count({ where: { blockedAt: { not: null } } }),
    db.profile.count({ where: { user: { blockedAt: null }, services: { some: { isActive: true, blocked: false } } } }),
    db.subscription.groupBy({ by: ["plan"], where: { user: { role: "USER" } }, _count: true }),
    db.invoice.groupBy({ by: ["currency"], where: { status: "PAID", paidAt: { gte: d30 } }, _sum: { totalQepik: true } }),
    db.order.count({ where: { createdAt: { gte: d30 } } }),
    db.invoice.count({ where: { issuedAt: { gte: d30 } } }),
    db.profileEvent.count({ where: { type: "VIEW", createdAt: { gte: d30 } } }),
    db.service.count({ where: { blocked: true } }),
    db.invoice.count({ where: { status: "CLAIMED_PAID" } }),
    db.user.findMany({ where: { role: "USER", createdAt: { gte: d30 } }, select: { createdAt: true } }),
    db.invoice.groupBy({ by: ["profileId"], where: { status: "PAID", currency: "AZN", paidAt: { gte: d30 } }, _sum: { totalQepik: true }, orderBy: { _sum: { totalQepik: "desc" } }, take: 5 }),
    db.user.findMany({
      where: { role: "USER" },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, firstName: true, lastName: true, email: true, createdAt: true, subscription: { select: { plan: true } }, profile: { select: { username: true, displayName: true } } },
    }),
    db.membership.groupBy({ by: ["profileId"], where: { role: { not: "OWNER" } } }),
    db.notification.count({ where: { status: "FAILED", createdAt: { gte: new Date(now.getTime() - 7 * DAY) } } }),
    db.activityLog.count({ where: { action: "ai_request", createdAt: { gte: startOfMonth() } } }),
  ]);

  const planCount = Object.fromEntries(PLANS.map((p) => [p, plans.find((x) => x.plan === p)?._count ?? 0])) as Record<(typeof PLANS)[number], number>;
  const paid = planCount.PRO + planCount.PRO_MAX;
  const mrr = Math.round(planCount.PRO * 999 + planCount.PRO_MAX * 2999);

  // Günlük qeydiyyatlar
  const buckets = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(d30.getTime() + i * DAY);
    return { key: d.toDateString(), label: `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, "0")}`, value: 0 };
  });
  const byKey = new Map(buckets.map((b) => [b.key, b]));
  for (const s of signups) {
    const b = byKey.get(new Date(s.createdAt.getFullYear(), s.createdAt.getMonth(), s.createdAt.getDate()).toDateString());
    if (b) b.value++;
  }
  const signupTop = niceTop(Math.max(1, ...buckets.map((b) => b.value)));

  const [feed, failed24] = await Promise.all([
    db.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    db.activityLog.count({ where: { action: "login_failed", createdAt: { gte: new Date(Date.now() - DAY) } } }),
  ]);

  const topProfiles = await db.profile.findMany({ where: { id: { in: top.map((t) => t.profileId) } }, select: { id: true, username: true, displayName: true, userId: true } });
  const topRows = top.map((t) => ({ ...t, profile: topProfiles.find((p) => p.id === t.profileId) }));

  const stats = "grid grid-cols-2 gap-x-8 gap-y-6 md:grid-cols-4";
  const more = "text-sm text-gray-500 underline-offset-4 hover:underline";

  return (
    <div className="flex flex-col gap-10">
      <div>
        <PageTitle title={tr("İcmal")} text={tr("Platformanın son 30 günü")} />
        <div className={stats}>
          <Kpi label={tr("İstifadəçilər")} value={String(users)} hint={tr("{0} aktiv satıcı", activeSellers)} href="/admin/users" />
          <Kpi label={tr("Yeni qeydiyyat")} value={String(newUsers)} trend={prevUsers ? ((newUsers - prevUsers) / prevUsers) * 100 : undefined} />
          <Kpi label={tr("Təxmini MRR")} value={formatMoney(mrr, "AZN")} hint={tr("{0} ödənişli abunə", paid)} />
          <Kpi label={tr("Ödənilmiş dövriyyə")} value={totals(gmv)} hint={tr("Satıcıların müştərilərdən aldığı")} />
          <Kpi label={tr("Sifarişlər")} value={String(orders30)} />
          <Kpi label={tr("Fakturalar")} value={String(invoices30)} hint={claimed ? tr("{0} təsdiq gözləyir", claimed) : undefined} href="/admin/invoices" />
          <Kpi label={tr("Səhifə baxışları")} value={String(views30)} />
          <Kpi label={tr("AI sorğuları (bu ay)")} value={String(aiRequests30)} href="/admin/ai" />
          <Kpi label={tr("Komandalı satıcı")} value={String(teamSellers.length)} href="/admin/team" />
          <Kpi label={tr("Bildiriş xətası (7 gün)")} value={String(notifFailed7d)} href="/admin/notifications" tone={notifFailed7d ? "danger" : "neutral"} />
          <Kpi label={tr("Bloklanmış")} value={`${blocked} / ${blockedServices}`} hint={tr("hesab / xidmət")} href="/admin/users?status=blocked" />
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr] [&>*]:min-w-0">
        <Section title={tr("Günlük qeydiyyatlar")}>
          <BarChart
            ariaLabel={tr("Günlük qeydiyyatlar")}
            data={buckets.map((b) => ({ label: b.label, value: b.value, display: tr("{0} qeydiyyat", b.value) }))}
            top={signupTop}
            ticks={[String(signupTop), signupTop >= 2 ? String(signupTop / 2) : "", "0"]}
          />
        </Section>

        <Section title={tr("Planlar")}>
          <table className="w-full text-sm">
            <tbody>
              {PLANS.map((p) => (
                <tr key={p} className="border-b border-gray-100">
                  <td className="py-2">
                    {tr(PLAN_NAMES[p])} <span className="text-gray-500">{PLAN_PRICES[p]} AZN</span>
                  </td>
                  <td className="py-2 text-right font-medium tabular-nums">{planCount[p]}</td>
                  <td className="w-16 py-2 text-right tabular-nums text-gray-500">{users ? Math.round((planCount[p] / users) * 100) : 0}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      </div>

      <div className="grid gap-10 lg:grid-cols-2 [&>*]:min-w-0">
        <Section title={tr("Son qeydiyyatlar")} action={<Link href="/admin/users" className={more}><T>Hamısı</T></Link>}>
          <table className="w-full text-sm">
            <tbody>
              {recent.map((u) => (
                <tr key={u.id} className="border-b border-gray-100">
                  <td className="py-2">
                    <Link href={`/admin/users/${u.id}`} prefetch={false} className="font-medium hover:underline">
                      {u.profile?.displayName || [u.firstName, u.lastName].filter(Boolean).join(" ") || u.email}
                    </Link>
                    <span className="block text-xs text-gray-500">{u.email}</span>
                  </td>
                  <td className="py-2">
                    <PlanBadge plan={u.subscription?.plan ?? "FREE"} />
                  </td>
                  <td className="py-2 text-right text-xs text-gray-500">{date(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section title={tr("Ən çox satan (30 gün, AZN)")}>
          {topRows.length ? (
            <table className="w-full text-sm">
              <tbody>
                {topRows.map((r) => (
                  <tr key={r.profileId} className="border-b border-gray-100">
                    <td className="py-2">
                      <Link href={`/admin/users/${r.profile?.userId}`} prefetch={false} className="font-medium hover:underline">
                        {r.profile?.displayName}
                      </Link>
                      <span className="block text-xs text-gray-500">@{r.profile?.username}</span>
                    </td>
                    <td className="py-2 text-right font-medium tabular-nums">{formatMoney(r._sum.totalQepik ?? 0, "AZN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-gray-500"><T>Bu dövrdə ödəniş yoxdur.</T></p>
          )}
        </Section>
      </div>

      <Section
        title={tr("Son fəaliyyət")}
        action={
          <span className="flex gap-4">
            {failed24 > 0 && (
              <Link href="/admin/logs?action=login_failed" className="text-sm font-medium text-red-700 underline-offset-4 hover:underline"><T>24 saatda</T>{" "}{failed24}{" "}<T>uğursuz giriş</T></Link>
            )}
            <Link href="/admin/logs" className={more}><T>Jurnal</T></Link>
          </span>
        }
      >
        <table className="w-full text-sm">
          <tbody>
            {feed.map((a) => (
              <tr key={a.id} className="border-b border-gray-100 align-top">
                <td className="w-36 py-2 text-xs tabular-nums text-gray-500">{dateTime(a.createdAt)}</td>
                <td className="py-2 font-medium">{tr(ACTIVITY_LABELS[a.action] ?? a.action)}</td>
                <td className="break-all py-2 pl-3 text-gray-500">{a.email ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!feed.length && <p className="text-sm text-gray-500"><T>Hələ fəaliyyət yoxdur.</T></p>}
      </Section>
    </div>
  );
}
