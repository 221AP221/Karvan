import type { Plan, Prisma } from "@/generated/prisma/client";
import { syncTeamWithPlan } from "@/lib/team";
import { db } from "@/lib/db";

// Pro Max sahibinə 1 Pro ayının pul dəyəri qədər Pro Max günü verilir (999 / 2999 × 30 ≈ 10)
const PRO_MAX_BONUS_DAYS = 10;

type Sub = { plan: Plan; currentPeriodEnd: Date | null } | null;

/** Bir aylıq Pro mükafatının abunəliyə təsiri. */
export function rewardPeriod(sub: Sub, now = new Date()) {
  const active = sub && sub.plan !== "FREE" && sub.currentPeriodEnd && sub.currentPeriodEnd > now ? sub.currentPeriodEnd : null;
  const plan: Plan = active ? sub!.plan : "PRO";
  const end = new Date(active ?? now);
  if (plan === "PRO_MAX") end.setDate(end.getDate() + PRO_MAX_BONUS_DAYS);
  else end.setMonth(end.getMonth() + 1);
  return { plan, end };
}

async function grant(tx: Prisma.TransactionClient, userId: string) {
  const sub = await tx.subscription.findUnique({ where: { userId } });
  const { plan, end } = rewardPeriod(sub);
  await tx.subscription.upsert({ where: { userId }, update: { plan, currentPeriodEnd: end }, create: { userId, plan, currentPeriodEnd: end } });
  await tx.activityLog.create({ data: { userId, action: "referral_reward", details: `${plan} · ${end.toISOString().slice(0, 10)}` } });
  return plan;
}

/**
 * Dəvət olunan satıcının ilk ödənişli abunəsində hər iki tərəfə mükafat.
 * "Tutma" və mükafat bir tranzaksiyadadır: təkrar çağırış heç nə vermir, xəta olarsa heç nə itmir.
 */
export async function rewardReferral(userId: string) {
  const granted = await db.$transaction(async (tx) => {
    const claimed = await tx.user.updateMany({
      where: { id: userId, referredById: { not: null }, referralRewardedAt: null },
      data: { referralRewardedAt: new Date() },
    });
    if (claimed.count === 0) return [];
    const { referredById } = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { referredById: true } });
    const referrer = await tx.user.findFirst({ where: { id: referredById!, blockedAt: null }, select: { id: true } });
    const done: { userId: string; plan: Plan }[] = [];
    for (const id of [userId, referrer?.id]) if (id) done.push({ userId: id, plan: await grant(tx, id) });
    return done;
  });

  // Tarif yüksəlibsə, dondurulmuş komanda üzvləri geri qayıdır
  for (const g of granted) {
    const profile = await db.profile.findUnique({ where: { userId: g.userId }, select: { id: true } });
    if (profile) await syncTeamWithPlan(profile.id, g.plan);
  }
  return granted.length;
}
