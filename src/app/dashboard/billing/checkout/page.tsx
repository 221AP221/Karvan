import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requirePageAccess } from "@/lib/auth";
import { getExtra } from "@/i18n/extra";
import { db } from "@/lib/db";
import { KARVAN_BANK, billingOpen, carryOverDays, isPaidPlan, newReference, priceFor } from "@/lib/billing";
import { getBillingGateway } from "@/lib/billing-gateway";
import { formatMoney } from "@/lib/money";
import { PLAN_NAMES } from "@/lib/plans";
import { type SearchParams, param } from "@/lib/search-params";
import { CheckoutForm } from "./CheckoutForm";
import { DocumentForm } from "./DocumentForm";

export const metadata: Metadata = { title: "Ödəniş" };

export default async function Checkout({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const plan = param(sp, "plan");
  if (!isPaidPlan(plan)) redirect("/dashboard/billing");

  const t = await getExtra();
  if (!billingOpen()) {
    return (
      <div className="mx-auto w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 text-center">
        <h1 className="text-xl font-bold">{t.soon}</h1>
        <p className="mt-2 text-sm text-gray-600">{t.soonText}</p>
      </div>
    );
  }

  // Tarif dəyişirsə, köhnə tarifin qalan müddəti yeni tarifdə neçə gün verir (FR-ABN-11)
  const profile = await requirePageAccess("billing");
  const sub = await db.subscription.findUnique({ where: { userId: profile.userId }, select: { plan: true, currentPeriodEnd: true } });
  const carryDays = carryOverDays(sub, plan);
  const owner = await db.user.findUnique({ where: { id: profile.userId }, select: { finCode: true, passportNumber: true } });
  if (!owner?.finCode && !owner?.passportNumber) return <DocumentForm t={t} />;

  return (
    <CheckoutForm
      plan={plan}
      planName={PLAN_NAMES[plan]}
      prices={{ 1: formatMoney(priceFor(plan, 1), "AZN"), 12: formatMoney(priceFor(plan, 12), "AZN"), monthlyOfYear: formatMoney(Math.round(priceFor(plan, 12) / 12), "AZN") }}
      amounts={{ 1: priceFor(plan, 1), 12: priceFor(plan, 12) }}
      reference={newReference()}
      bank={KARVAN_BANK}
      cardAvailable={Boolean(getBillingGateway())}
      sandbox={getBillingGateway()?.name === "sandbox"}
      carryDays={carryDays}
    />
  );
}
