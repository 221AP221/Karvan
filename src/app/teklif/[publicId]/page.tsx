import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale } from "@/i18n/server";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { respondToOffer } from "./actions";

export const metadata: Metadata = { title: "Təklif", robots: { index: false, follow: false } };

const WORDS = {
  az: { offer: "Təklif", terms: "Şərtlər", agree: "Şərtləri oxudum və qəbul edirəm", name: "Ad və soyadınız", accept: "Qəbul edirəm", decline: "İmtina", accepted: "Təklif qəbul edilib", declined: "Təklifdən imtina edilib", pay: "Fakturaya keç", soon: "Satıcı fakturanı sizə göndərəcək." },
  en: { offer: "Offer", terms: "Terms", agree: "I have read and accept the terms", name: "Your full name", accept: "Accept", decline: "Decline", accepted: "Offer accepted", declined: "Offer declined", pay: "Go to invoice", soon: "The seller will send you the invoice." },
  ru: { offer: "Предложение", terms: "Условия", agree: "Я прочитал(а) и принимаю условия", name: "Имя и фамилия", accept: "Принять", decline: "Отклонить", accepted: "Предложение принято", declined: "Предложение отклонено", pay: "Перейти к счёту", soon: "Продавец отправит вам счёт." },
  tr: { offer: "Teklif", terms: "Şartlar", agree: "Şartları okudum ve kabul ediyorum", name: "Adınız ve soyadınız", accept: "Kabul ediyorum", decline: "Reddet", accepted: "Teklif kabul edildi", declined: "Teklif reddedildi", pay: "Faturaya git", soon: "Satıcı faturayı size gönderecek." },
};

export default async function OfferPage({ params }: { params: Promise<{ publicId: string }> }) {
  const { publicId } = await params;
  const offer = await db.offer.findUnique({ where: { publicId }, include: { profile: { select: { displayName: true } } } });
  if (!offer) notFound();
  const invoice = offer.invoiceId ? await db.invoice.findUnique({ where: { id: offer.invoiceId }, select: { publicId: true, status: true } }) : null;
  const t = WORDS[(await getLocale()) as keyof typeof WORDS] ?? WORDS.az;

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 text-gray-900">
        <p className="text-sm text-gray-500">{offer.profile.displayName}</p>
        <h1 className="text-xl font-bold">
          {t.offer}: {offer.title}
        </h1>
        <p className="mt-2 text-2xl font-semibold">{formatMoney(offer.amountQepik, "AZN")}</p>
        <h2 className="mt-5 font-medium">{t.terms}</h2>
        <p className="mt-1 whitespace-pre-line break-words text-sm text-gray-700">{offer.terms}</p>

        {offer.status === "SENT" ? (
          <form action={respondToOffer.bind(null, publicId)} className="mt-6 flex flex-col gap-3 text-sm">
            <input name="signedName" aria-label={t.name} placeholder={t.name} maxLength={100} className="rounded-lg border border-gray-300 px-3 py-2" />
            <label className="flex items-start gap-2">
              <input type="checkbox" name="agree" className="mt-1" />
              {t.agree}
            </label>
            <button name="answer" value="accept" className="rounded-full bg-[var(--brand)] py-2.5 font-semibold text-white">
              {t.accept}
            </button>
            <button name="answer" value="decline" className="rounded-full border border-gray-300 py-2 font-medium">
              {t.decline}
            </button>
          </form>
        ) : (
          <div className="mt-6 rounded-xl bg-gray-50 p-4 text-sm">
            <p className="font-medium">{offer.status === "ACCEPTED" ? t.accepted : t.declined}</p>
            {offer.status === "ACCEPTED" &&
              (invoice && invoice.status !== "DRAFT" ? (
                <a href={`/i/${invoice.publicId}`} className="mt-2 inline-block text-[var(--brand)] underline">
                  {t.pay}
                </a>
              ) : (
                <p className="mt-1 text-gray-600">{t.soon}</p>
              ))}
          </div>
        )}
      </div>
    </main>
  );
}
