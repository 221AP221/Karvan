import Link from "next/link";
import { getLocale } from "@/i18n/server";

const WORDS = {
  az: { title: "Səhifə tapılmadı", text: "Ünvan səhv yazılıb və ya səhifə silinib.", home: "Ana səhifə" },
  en: { title: "Page not found", text: "The address is wrong or the page was removed.", home: "Home" },
  ru: { title: "Страница не найдена", text: "Адрес введён неверно или страница удалена.", home: "На главную" },
  tr: { title: "Sayfa bulunamadı", text: "Adres yanlış ya da sayfa kaldırılmış.", home: "Ana sayfa" },
};

export default async function NotFound() {
  const t = WORDS[(await getLocale()) as keyof typeof WORDS] ?? WORDS.az;
  return (
    <main className="grid min-h-[70vh] place-items-center px-4 text-center">
      <div>
        <p className="text-5xl font-bold text-[var(--brand)]">404</p>
        <h1 className="mt-3 text-xl font-bold">{t.title}</h1>
        <p className="mt-1 text-gray-500">{t.text}</p>
        <Link href="/" className="mt-5 inline-block rounded-full bg-[var(--brand)] px-5 py-2.5 font-semibold text-white">
          {t.home}
        </Link>
      </div>
    </main>
  );
}
