import "@fontsource-variable/ibm-plex-sans";
import {
  Bell,
  CreditCard,
  FileText,
  LayoutDashboard,
  LayoutGrid,
  ScrollText,
  Settings,
  Sparkles,
  Star,
  Ticket,
  Users,
  UsersRound,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { logout } from "../(auth)/actions";
import { type NavGroup, AdminNav } from "./nav";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin | Karvan" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const name = [admin.firstName, admin.lastName].filter(Boolean).join(" ") || "Admin";

  // Yan paneldəki diqqət nişanları: nəzarət tələb edən şeylər bir baxışda görünsün
  const [failedNotifications, claimedInvoices] = await Promise.all([
    db.notification.count({ where: { status: "FAILED", createdAt: { gte: new Date(Date.now() - 24 * 3_600_000) } } }),
    db.invoice.count({ where: { status: "CLAIMED_PAID" } }),
  ]);

  const groups: NavGroup[] = [
    { items: [{ href: "/admin", label: "İcmal", icon: <LayoutDashboard size={17} strokeWidth={1.8} aria-hidden /> }] },
    {
      label: "Satıcılar",
      items: [
        { href: "/admin/users", label: "İstifadəçilər", icon: <Users size={17} strokeWidth={1.8} aria-hidden /> },
        { href: "/admin/team", label: "Komanda üzvləri", icon: <UsersRound size={17} strokeWidth={1.8} aria-hidden /> },
        { href: "/admin/services", label: "Xidmətlər", icon: <LayoutGrid size={17} strokeWidth={1.8} aria-hidden /> },
        { href: "/admin/reviews", label: "Rəylər", icon: <Star size={17} strokeWidth={1.8} aria-hidden /> },
      ],
    },
    {
      label: "Maliyyə",
      items: [
        { href: "/admin/payments", label: "Ödənişlər", icon: <CreditCard size={17} strokeWidth={1.8} aria-hidden /> },
        { href: "/admin/campaigns", label: "Kampaniyalar", icon: <Ticket size={17} strokeWidth={1.8} aria-hidden /> },
        { href: "/admin/invoices", label: "Fakturalar", icon: <FileText size={17} strokeWidth={1.8} aria-hidden />, badge: claimedInvoices },
      ],
    },
    {
      label: "Sistem",
      items: [
        { href: "/admin/notifications", label: "Bildirişlər", icon: <Bell size={17} strokeWidth={1.8} aria-hidden />, badge: failedNotifications },
        { href: "/admin/ai", label: "AI istifadəsi", icon: <Sparkles size={17} strokeWidth={1.8} aria-hidden /> },
        { href: "/admin/logs", label: "Jurnal", icon: <ScrollText size={17} strokeWidth={1.8} aria-hidden /> },
        { href: "/admin/settings", label: "Parametrlər", icon: <Settings size={17} strokeWidth={1.8} aria-hidden /> },
      ],
    },
  ];

  return (
    <div className="panel min-h-screen bg-white text-gray-900 lg:grid lg:grid-cols-[220px_1fr]">
      <aside className="flex min-w-0 flex-col border-b border-gray-200 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-2 px-5 py-4">
          <Logo size="sm" />
          <span className="text-sm text-gray-500">admin</span>
        </div>
        <AdminNav groups={groups} />
        <div className="mt-auto hidden border-t border-gray-200 px-5 py-4 text-sm lg:block">
          <p className="truncate font-medium">{name}</p>
          <p className="truncate text-xs text-gray-500" title={admin.email ?? undefined}>
            {admin.role === "SUPER_ADMIN" ? "Super admin" : "Admin"}, {admin.email}
          </p>
          <div className="mt-3 flex items-center justify-between">
            <Link href="/" target="_blank" className="text-gray-600 underline-offset-4 hover:underline">
              Sayta keç
            </Link>
            <form action={logout}>
              <button className="text-gray-600 underline-offset-4 hover:text-red-700 hover:underline">Çıxış</button>
            </form>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <div className="flex justify-end gap-4 px-4 pt-3 text-sm lg:hidden">
          <Link href="/" target="_blank" className="text-gray-600 underline">
            Sayta keç
          </Link>
          <form action={logout}>
            <button className="text-gray-600 underline">Çıxış</button>
          </form>
        </div>
        <main className="max-w-6xl px-4 py-6 sm:px-10 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
