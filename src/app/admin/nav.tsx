"use client";

import { useTr } from "@/i18n/admin/client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; icon: React.ReactNode; badge?: number };
export type NavGroup = { label?: string; items: NavItem[] };

export function AdminNav({ groups }: { groups: NavGroup[] }) {
  const tr = useTr();
  const pathname = usePathname();
  return (
    <nav aria-label={tr("Admin bölmələri")} className="flex gap-4 overflow-x-auto px-3 pb-3 lg:flex-col lg:gap-4 lg:overflow-visible">
      {groups.map((group, gi) => (
        <div key={gi} className="flex shrink-0 flex-col lg:shrink">
          {group.label && <p className="hidden px-2 pb-1 text-xs text-gray-500 lg:block">{group.label}</p>}
          <div className="flex gap-1 lg:flex-col lg:gap-0">
            {group.items.map((item) => {
              const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex shrink-0 items-center gap-2 rounded-md px-2 py-1.5 text-sm ${active ? "bg-gray-100 font-medium text-gray-900" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
                >
                  <span className="truncate">{item.label}</span>
                  {!!item.badge && <span className="ml-auto text-xs font-semibold tabular-nums text-[#d6127e]">{item.badge > 99 ? "99+" : item.badge}</span>}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
