import { db } from "@/lib/db";
import { invoiceUrl } from "@/lib/invoices";
import { formatMoney } from "@/lib/money";
import { sendEmail } from "@/lib/notify";
import { PLAN_NAMES } from "@/lib/plans";
import { sendPush } from "@/lib/push";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export type Senders = { email: typeof sendEmail; push: typeof sendPush };

const appUrl = () => process.env.NEXT_PUBLIC_APP_URL ?? "https://karvan.az";
const when = (d: Date) => d.toLocaleString("az-AZ", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/**
 * Əvvəlcə nişanı "tutur" (paralel cron iki dəfə göndərməsin), göndərilməsə geri qaytarır ki,
 * növbəti işləmədə yenidən cəhd olunsun.
 */
async function once(claim: () => Promise<{ count: number }>, send: () => Promise<boolean>, release: () => Promise<unknown>) {
  if (!(await claim()).count) return 0;
  if (await send().catch(() => false)) return 1;
  await release();
  return 0;
}

/** 24 saatdır təsdiqlənməyən "Ödədim" və cavabsız sifariş barədə satıcıya push. */
export async function nudgeSellers(now: Date, { push }: Senders) {
  let sent = 0;
  const claims = await db.invoice.findMany({
    where: { status: "CLAIMED_PAID", claimedAt: { lte: new Date(now.getTime() - DAY) }, claimNudgedAt: null },
    take: 200,
  });
  for (const i of claims) {
    sent += await once(
      () => db.invoice.updateMany({ where: { id: i.id, claimNudgedAt: null }, data: { claimNudgedAt: now } }),
      () => push(i.profileId, { title: "Ödəniş təsdiq gözləyir", body: `${i.customerName} · ${i.number}: hesabınızı yoxlayıb təsdiqləyin.`, linkPath: `/dashboard/invoices/${i.id}` }),
      () => db.invoice.update({ where: { id: i.id }, data: { claimNudgedAt: null } }),
    );
  }
  const orders = await db.order.findMany({
    where: { status: "PENDING_APPROVAL", nudgedAt: null, createdAt: { lte: new Date(now.getTime() - DAY), gte: new Date(now.getTime() - 7 * DAY) } },
    take: 200,
  });
  for (const o of orders) {
    sent += await once(
      () => db.order.updateMany({ where: { id: o.id, nudgedAt: null }, data: { nudgedAt: now } }),
      () => push(o.profileId, { title: "Cavabsız sifariş", body: `${o.customerName} bir gündür cavab gözləyir.`, linkPath: "/dashboard/orders" }),
      () => db.order.update({ where: { id: o.id }, data: { nudgedAt: null } }),
    );
  }
  return sent;
}

/** Vaxtı keçmiş rezervasiyanı, avtomatik çıxma açıq olan paketdən bir dəfə çıxır. */
export async function countPackageSessions(now: Date) {
  let counted = 0;
  const packages = await db.sessionPackage.findMany({ where: { autoCount: true, customerPhone: { not: null } }, orderBy: { createdAt: "asc" } });
  for (const p of packages) {
    let used = p.used;
    if (used >= p.total) continue;
    const orders = await db.order.findMany({
      where: {
        profileId: p.profileId,
        customerPhone: p.customerPhone!,
        status: "APPROVED",
        packageCountedAt: null,
        scheduledAt: { gte: p.createdAt },
        scheduledEndAt: { lte: now },
      },
      orderBy: { scheduledAt: "asc" },
      take: p.total - used,
    });
    for (const o of orders) {
      // Sifarişin nişanı və paketin sayğacı birlikdə yazılır: bir seans iki paketdən çıxmasın
      counted += await db.$transaction(async (tx) => {
        const claimed = await tx.order.updateMany({ where: { id: o.id, packageCountedAt: null }, data: { packageCountedAt: now } });
        if (!claimed.count) return 0;
        await tx.sessionPackage.update({ where: { id: p.id }, data: { used: { increment: 1 } } });
        return 1;
      });
      used += 1;
    }
  }
  return counted;
}

/** Rezervasiyaya bir gündən az qalanda müştəriyə (e-poçtu varsa) və satıcıya xatırlatma. */
export async function remindBookings(now: Date, { email, push }: Senders) {
  let sent = 0;
  const orders = await db.order.findMany({
    where: { status: "APPROVED", reminderSentAt: null, scheduledAt: { gt: now, lte: new Date(now.getTime() + DAY) } },
    include: { service: { select: { title: true } }, profile: { select: { displayName: true, notifyEmail: true, user: { select: { email: true } } } } },
    take: 200,
  });
  for (const o of orders) {
    const title = o.service?.title ?? "Xidmət";
    const at = when(o.scheduledAt!);
    const sellerEmail = o.profile.notifyEmail ?? o.profile.user.email;
    sent += await once(
      () => db.order.updateMany({ where: { id: o.id, reminderSentAt: null }, data: { reminderSentAt: now } }),
      async () => {
        const results = await Promise.all([
          o.customerEmail
            ? email({ to: o.customerEmail, subject: `Xatırlatma: ${at}`, text: `Salam, ${o.customerName}!\n\n${o.profile.displayName}: “${title}” rezervasiyanız ${at} vaxtındadır.` })
            : false,
          sellerEmail ? email({ to: sellerEmail, subject: `Sabahkı rezervasiya: ${o.customerName}`, text: `${o.customerName} (${o.customerPhone}), “${title}”, ${at}.` }) : false,
          push(o.profileId, { title: "Rezervasiya yaxınlaşır", body: `${o.customerName} · ${title} · ${at}`, linkPath: "/dashboard/booking" }),
        ]);
        return results.some(Boolean);
      },
      () => db.order.update({ where: { id: o.id }, data: { reminderSentAt: null } }),
    );
  }
  return sent;
}

/** Ödəniş təsdiqlənəndə müştəriyə qəbz və rəy xahişi (rəy forması faktura səhifəsindədir). */
export async function sendReceipts(now: Date, { email }: Senders) {
  let sent = 0;
  // Yalnız son 2 günün ödənişləri: funksiya qoşulanda köhnə müştərilərə toplu məktub getməsin
  const invoices = await db.invoice.findMany({
    where: { status: "PAID", receiptEmailedAt: null, customerEmail: { not: null }, paidAt: { gte: new Date(now.getTime() - 2 * DAY) } },
    include: { profile: { select: { displayName: true } } },
    take: 200,
  });
  for (const i of invoices) {
    sent += await once(
      () => db.invoice.updateMany({ where: { id: i.id, receiptEmailedAt: null }, data: { receiptEmailedAt: now } }),
      () =>
        email({
          to: i.customerEmail!,
          subject: `Ödəniş qəbul edildi: ${i.number}`,
          text: `Salam, ${i.customerName}!\n\n${i.profile.displayName} ${formatMoney(i.totalQepik, i.currency)} ödənişinizi təsdiqlədi.\n\nFakturaya baxmaq və rəy yazmaq üçün: ${invoiceUrl(i.publicId)}`,
        }),
      () => db.invoice.update({ where: { id: i.id }, data: { receiptEmailedAt: null } }),
    );
  }
  return sent;
}

/** Bazar ertəsi, satıcı açıbsa: keçən 7 günün xülasəsi. */
export async function sendWeeklySummaries(now: Date, { email }: Senders) {
  if (now.getDay() !== 1) return 0;
  let sent = 0;
  const recently = new Date(now.getTime() - 6 * DAY);
  const since = new Date(now.getTime() - 7 * DAY);
  const profiles = await db.profile.findMany({
    where: { weeklySummary: true, OR: [{ weeklySummaryAt: null }, { weeklySummaryAt: { lt: recently } }], user: { blockedAt: null } },
    select: { id: true, weeklySummaryAt: true, notifyEmail: true, user: { select: { email: true } } },
    take: 500,
  });
  for (const p of profiles) {
    const to = p.notifyEmail ?? p.user.email;
    if (!to) continue;
    const [paid, orders, overdue] = await Promise.all([
      db.invoice.groupBy({ by: ["currency"], where: { profileId: p.id, status: "PAID", paidAt: { gte: since } }, _sum: { totalQepik: true } }),
      db.order.count({ where: { profileId: p.id, createdAt: { gte: since } } }),
      db.invoice.count({ where: { profileId: p.id, status: "OVERDUE" } }),
    ]);
    const total = paid.map((r) => formatMoney(r._sum.totalQepik ?? 0, r.currency)).join(" + ") || formatMoney(0, "AZN");
    sent += await once(
      () => db.profile.updateMany({ where: { id: p.id, weeklySummaryAt: p.weeklySummaryAt }, data: { weeklySummaryAt: now } }),
      () => email({ to, subject: "Karvan: həftəlik xülasə", text: `Son 7 gün:\n\nÖdənilib: ${total}\nYeni sifariş: ${orders}\nGecikən faktura: ${overdue}\n\nPanel: ${appUrl()}/dashboard` }),
      () => db.profile.update({ where: { id: p.id }, data: { weeklySummaryAt: p.weeklySummaryAt } }),
    );
  }
  return sent;
}

/** Ödənişli tarifin bitməsinə 3 gün qalmış bir xəbərdarlıq. */
export async function warnExpiringPlans(now: Date, { email }: Senders) {
  let sent = 0;
  const subs = await db.subscription.findMany({
    where: { plan: { not: "FREE" }, currentPeriodEnd: { gt: now, lte: new Date(now.getTime() + 3 * DAY) } },
    include: { user: { select: { email: true } } },
    take: 500,
  });
  for (const s of subs) {
    const end = s.currentPeriodEnd!;
    if (!s.user.email || s.expiryNotifiedFor?.getTime() === end.getTime()) continue;
    sent += await once(
      () => db.subscription.updateMany({ where: { id: s.id, expiryNotifiedFor: s.expiryNotifiedFor }, data: { expiryNotifiedFor: end } }),
      () => email({ to: s.user.email!, subject: `${PLAN_NAMES[s.plan]} planınız bitir`, text: `${PLAN_NAMES[s.plan]} planınız ${end.toLocaleDateString("az-AZ")} tarixində bitir. Məlumatlarınız silinmir. Uzatmaq üçün: ${appUrl()}/dashboard/billing` }),
      () => db.subscription.update({ where: { id: s.id }, data: { expiryNotifiedFor: s.expiryNotifiedFor } }),
    );
  }
  return sent;
}

/** Cron-un çağırdığı hamısı; biri xəta versə digərləri işləyir. */
export async function runAutomations(now = new Date(), senders: Senders = { email: sendEmail, push: sendPush }) {
  const jobs = { nudges: nudgeSellers, sessions: countPackageSessions, bookings: remindBookings, receipts: sendReceipts, weekly: sendWeeklySummaries, expiring: warnExpiringPlans };
  const result: Record<string, number | string> = {};
  for (const [name, job] of Object.entries(jobs)) {
    try {
      result[name] = await job(now, senders);
    } catch (error) {
      console.error(`avtomatlaşdırma: ${name}`, error);
      result[name] = "xəta";
    }
  }
  return result;
}
