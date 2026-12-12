"use client";

import { CalendarDays, ChartColumn, Ellipsis, FileText, House, Inbox, Star, Store, UserRound, Users, Wrench, Bell, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const ICONS: Record<string, typeof House> = {
  "/dashboard": House,
  "/dashboard/orders": Inbox,
  "/dashboard/invoices": FileText,
  "/dashboard/services": ShoppingBag,
  "/dashboard/customers": Users,
  "/dashboard/tools": Wrench,
  "/dashboard/booking": CalendarDays,
  "/dashboard/analytics": ChartColumn,
  "/dashboard/reviews": Star,
  "/dashboard/notifications": Bell,
  "/dashboard/profile": UserRound,
};
const MAIN = ["/dashboard", "/dashboard/orders", "/dashboard/invoices", "/dashboard/services"];

export type NavItem = { href: string; label: string; badge?: number };

// Telefon üçün alt menyu: dörd əsas bölmə barmağın altında, qalanları "Daha çox" vərəqində.
// `items` artıq rola görə süzülüb gəlir.
export function BottomNav({ items, more, moreLabel }: { items: NavItem[]; more: React.ReactNode; moreLabel: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const main = items.filter((i) => MAIN.includes(i.href));
  const rest = items.filter((i) => !MAIN.includes(i.href));
  const current = (href: string) => (href === "/dashboard" ? pathname === href : pathname.startsWith(href));
  const tab = "relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium";

  return (
    <div className="bottom-nav md:hidden">
      {open && (
        <>
          <button type="button" aria-label={moreLabel} onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-black/30" />
          <div className="fixed inset-x-0 bottom-14 z-50 max-h-[70vh] overflow-y-auto rounded-t-2xl border-t border-gray-200 bg-white p-3">
            <ul className="grid grid-cols-3 gap-2">
              {rest.map((i) => {
                const Icon = ICONS[i.href] ?? Store;
                return (
                  <li key={i.href}>
                    <Link href={i.href} className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl p-2 text-center text-xs ${current(i.href) ? "bg-gray-100 text-[var(--brand)]" : "text-gray-700"}`}>
                      <Icon size={20} aria-hidden />
                      {i.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3 text-sm">{more}</div>
          </div>
        </>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-50 flex border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)]">
        {main.map((i) => {
          const Icon = ICONS[i.href] ?? Store;
          return (
            <Link key={i.href} href={i.href} aria-current={current(i.href) ? "page" : undefined} className={`${tab} ${current(i.href) && !open ? "text-[var(--brand)]" : "text-gray-500"}`}>
              <Icon size={20} aria-hidden />
              <span className="max-w-full truncate">{i.label}</span>
              {!!i.badge && <span className="absolute right-1/2 top-1 -mr-5 rounded-full bg-[var(--brand)] px-1.5 text-[11px] leading-4 text-white">{i.badge}</span>}
            </Link>
          );
        })}
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`${tab} ${open || rest.some((i) => current(i.href)) ? "text-[var(--brand)]" : "text-gray-500"}`}>
          <Ellipsis size={20} aria-hidden />
          <span className="max-w-full truncate">{moreLabel}</span>
        </button>
      </nav>
    </div>
  );
}
