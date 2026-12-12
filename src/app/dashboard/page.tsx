import Link from "next/link";
import { InvoiceTable } from "@/components/InvoiceTable";
import { Card, buttonClass } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { getDictionary, getLocale } from "@/i18n/server";
import { db } from "@/lib/db";
import { OPEN_STATUSES } from "@/lib/invoice-status";
import { formatMoney, formatTotals } from "@/lib/money";
import { QuickReplies } from "./QuickReplies";
import { PLAN_LIMITS, startOfMonth } from "@/lib/plans";
import { parseTime } from "@/lib/booking";
import { invoicesUsedThisMonth } from "@/lib/invoices";
import { CopyLink } from "./invoices/[id]/client";
import { MonthCalendar } from "./MonthCalendar";
import { PageQr } from "./PageQr";

export default async function Dashboard() {
  const profile = await requireProfile();
  const locale = await getLocale();
  const dict = getDictionary(locale).panel;
  const t = dict.home;
  const plan = profile.user.subscription?.plan ?? "FREE";
  const where = { profileId: profile.id };

  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const [recent, pendingOrders, usedThisMonth, paidThisMonth, outstanding, serviceCount, linkCount, workCount, monthOrders] = await Promise.all([
    db.invoice.findMany({ where, orderBy: { issuedAt: "desc" }, take: 5 }),
    db.order.count({ where: { ...where, status: "PENDING_APPROVAL" } }),
    invoicesUsedThisMonth(profile.id),
    db.invoice.groupBy({ by: ["currency"], where: { ...where, status: "PAID", paidAt: { gte: startOfMonth() } }, _sum: { totalQepik: true } }),
    db.invoice.groupBy({ by: ["currency"], where: { ...where, status: { in: OPEN_STATUSES } }, _sum: { totalQepik: true } }),
    db.service.count({ where }),
    db.socialLink.count({ where }),
    db.portfolioItem.count({ where }),
    // Cari ayın sifarişləri: təqvimdə günlərin yüklənməsi üçün. İş saatı indi xidmət
    // səviyyəsində olduğu üçün hansı xidmətin bronu olduğu da lazımdır (FR-REZ-12).
    db.order.findMany({
      where: {
        ...where,
        status: { not: "REJECTED" },
        OR: [{ scheduledAt: { gte: startOfMonth(), lt: nextMonth } }, { scheduledAt: null, createdAt: { gte: startOfMonth(), lt: nextMonth } }],
      },
      select: {
        createdAt: true,
        scheduledAt: true,
        scheduledEndAt: true,
        service: { select: { bookingEnabled: true, workStart: true, workEnd: true } },
      },
    }),
  ]);
  const limit = PLAN_LIMITS[plan].invoicesPerMonth;
  const services = await db.service.findMany({
    where: { ...where, isActive: true, blocked: false },
    orderBy: { position: "asc" },
    take: 10,
    select: { title: true, priceType: true, amountQepik: true, currency: true },
  });
  const pageUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/${profile.username}`;

  // Aylıq təqvim: günlərə görə sifariş sayı və günün dolub-dolmadığı.
  // Hər xidmətin öz iş saatı olduğu üçün günün tutumu — həmin gün bronu olan xidmətlərin iş
  // pəncərələrinin birləşməsidir (ən erkən başlama → ən gec bitmə); tək ustanın təqvimi üçün
  // məqbul təxmindir. Heç bir xidmətdə rezervasiya açıq deyilsə "dolu" işarəsi göstərilmir.
  const byDay = new Map<number, { orders: number; minutes: number; start: number; end: number; bookable: boolean }>();
  for (const o of monthOrders) {
    const day = (o.scheduledAt ?? o.createdAt).getDate();
    const entry = byDay.get(day) ?? { orders: 0, minutes: 0, start: Infinity, end: -Infinity, bookable: false };
    entry.orders += 1;
    if (o.scheduledAt && o.scheduledEndAt) entry.minutes += (o.scheduledEndAt.getTime() - o.scheduledAt.getTime()) / 60000;
    if (o.service?.bookingEnabled) {
      entry.bookable = true;
      entry.start = Math.min(entry.start, parseTime(o.service.workStart) ?? 540);
      entry.end = Math.max(entry.end, parseTime(o.service.workEnd) ?? 1080);
    }
    byDay.set(day, entry);
  }
  const load = [...byDay.entries()].map(([day, v]) => ({
    day,
    orders: v.orders,
    full: v.bookable && v.end > v.start && v.minutes >= v.end - v.start,
  }));

  // seo.ts-dəki fill() sətir keçidlərini sıxır, mesaj mətnində isə onlar lazımdır
  const message = (template: string, vars: Record<string, string>) => template.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? "");
  // Mükafat hesab sahibinə aiddir, ona görə komanda üzvünə kart göstərilmir
  const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/signup?ref=${profile.username}`;
  const [invited, rewarded] = profile.isOwner
    ? await Promise.all([
        db.user.count({ where: { referredById: profile.userId } }),
        db.user.count({ where: { referredById: profile.userId, referralRewardedAt: { not: null } } }),
      ])
    : [0, 0];
  const priceList = services
    .map((s) => `• ${s.title}: ${s.priceType === "FIXED" && s.amountQepik != null ? formatMoney(s.amountQepik, s.currency) : t.replyNegotiable}`)
    .join("\n");
  const replies = [
    ...(priceList ? [{ label: t.replyPriceLabel, text: message(t.replyPrice, { list: priceList, url: pageUrl }) }] : []),
    { label: t.replyOrderLabel, text: message(t.replyOrder, { url: pageUrl }) },
    ...(profile.city ? [{ label: t.replyCityLabel, text: message(t.replyCity, { city: profile.city, url: pageUrl }) }] : []),
  ];

  const steps = [
    { done: Boolean(profile.avatarUrl), label: t.stepAvatar, href: "/dashboard/profile" },
    { done: linkCount > 0, label: t.stepSocial, href: "/dashboard/profile/social" },
    { done: Boolean(profile.about) || workCount > 0, label: t.stepAbout, href: "/dashboard/profile/portfolio" },
    { done: serviceCount > 0, label: t.stepService, href: "/dashboard/services/new" },
    { done: Boolean(profile.cardNumber || profile.iban || profile.paymentLink), label: t.stepPayment, href: "/dashboard/settings" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">{t.hello.replace("{name}", profile.displayName)}</h1>

      {/* Sol sütun: başlanğıc və göstəricilər; sağda ayın təqvimi */}
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-6">
          {steps.some((s) => !s.done) && (
            <Card title={t.start}>
              <ul className="flex flex-col gap-2 text-sm">
                {steps.map((step) => (
                  <li key={step.label} className="flex items-center gap-2">
                    <span className={step.done ? "text-green-600" : "text-gray-300"}>{step.done ? "✓" : "○"}</span>
                    {step.done ? (
                      <span className="text-gray-500 line-through">{step.label}</span>
                    ) : (
                      <Link href={step.href} className="text-[var(--brand)] hover:underline">{step.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {/* 4 sütun yalnız çox geniş ekranda: dar sütunda məbləğlər iki sətrə düşürdü */}
          <section className="grid grid-cols-2 gap-3 max-md:gap-2 2xl:grid-cols-4">
            <Stat label={t.paidThisMonth} value={formatTotals(paidThisMonth)} />
            <Stat label={t.outstanding} value={formatTotals(outstanding)} />
            <Stat label={t.pendingOrders} value={String(pendingOrders)} href={pendingOrders ? "/dashboard/orders" : undefined} />
            <Stat label={t.invoiceLimit} value={limit === Infinity ? t.unlimited : `${usedThisMonth} / ${limit}`} />
          </section>

          {/* FR-FAK-18: limitin 80%-inə çatanda yüksəltmə təklifi */}
          {limit !== Infinity && usedThisMonth >= limit * 0.8 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--brand)]/30 bg-[var(--brand)]/5 p-4">
              <p className="text-sm text-gray-700">
                {t.upgradeNudge.replace("{used}", String(usedThisMonth)).replace("{limit}", String(limit))}
              </p>
              <Link href="/dashboard/settings" className={buttonClass}>{t.upgradeCta}</Link>
            </div>
          )}

        </div>

        <MonthCalendar year={now.getFullYear()} month={now.getMonth()} load={load} today={now} />
      </div>

      {/* Səhifə linki solda, QR sağda: eyni şeyin iki formasıdır, bir sətirdə yer tutur. */}
      <Card>
        <div className="flex items-center justify-between gap-6">
          <div className="min-w-0">
            <h2 className="font-semibold">{t.yourPage}</h2>
            <div className="mt-2 flex min-w-0 flex-wrap items-center gap-3">
              <a href={pageUrl} target="_blank" className="truncate text-sm text-[var(--brand)] hover:underline">{pageUrl}</a>
              <CopyLink url={pageUrl} />
            </div>
          </div>
          <div className="flex flex-col items-center gap-1">
            <PageQr url={pageUrl} username={profile.username} />
            <a href="/api/qr-card" className="text-xs text-[var(--brand)] hover:underline">{t.qrCard}</a>
          </div>
        </div>
      </Card>

      <QuickReplies title={t.quickTitle} copy={t.quickCopy} copied={t.quickCopied} items={replies} />

      {profile.isOwner && (
        <Card title={t.inviteTitle}>
          <p className="text-sm text-gray-600">{t.inviteText}</p>
          <p className="mt-2 break-all text-sm font-medium">{inviteUrl}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <CopyLink url={inviteUrl} />
            <span className="text-sm text-gray-500">{message(t.inviteStats, { total: String(invited), rewarded: String(rewarded) })}</span>
          </div>
        </Card>
      )}

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">{t.recentInvoices}</h2>
          <Link href="/dashboard/invoices/new" className={buttonClass}>{t.newInvoice}</Link>
        </div>
        <InvoiceTable invoices={recent} words={dict.common} locale={locale} emptyText={dict.common.noInvoices} />
      </div>
    </div>
  );
}

function Stat({ label, value, href }: { label: string; value: string; href?: string }) {
  const body = (
    <>
      {/* Başlıq iki sətrə düşə bilər; rəqəm bir sətirdə qalır ki, kartlarda eyni xəttə düşsün */}
      <p className="min-h-[2rem] text-xs leading-4 text-gray-500">{label}</p>
      <p className="mt-auto truncate pt-1 text-base font-semibold whitespace-nowrap">{value}</p>
    </>
  );
  const className = "flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-4 max-md:rounded-xl max-md:p-3";
  return href ? <Link href={href} className={`${className} hover:border-[var(--brand)]`}>{body}</Link> : <div className={className}>{body}</div>;
}
