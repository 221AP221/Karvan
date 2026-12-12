import "@fontsource-variable/ibm-plex-sans";
import { Settings } from "lucide-react";
import Link from "next/link";
import { isImpersonating, requireProfile } from "@/lib/auth";
import { NAV_PERMISSION, ROLE_LABELS, can, workspacesFor } from "@/lib/team";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";
import { getDictionary, getLocale } from "@/i18n/server";
import { stopImpersonationAction } from "./impersonation";
import { db } from "@/lib/db";
import { BackButton } from "@/components/BackButton";
import { Logo } from "@/components/Logo";
import { logout } from "../(auth)/actions";
import { BottomNav } from "./BottomNav";

// Paneldəki bölmələr: adlar seçilmiş dildən gəlir (FR-DIL-06)
const NAV = [
  { href: "/dashboard", key: "dashboard" },
  { href: "/dashboard/orders", key: "orders" },
  { href: "/dashboard/invoices", key: "invoices" },
  { href: "/dashboard/customers", key: "customers" },
  { href: "/dashboard/tools", key: "tools" },
  { href: "/dashboard/services", key: "services" },
  { href: "/dashboard/booking", key: "booking" },
  { href: "/dashboard/analytics", key: "analytics" },
  { href: "/dashboard/reviews", key: "reviews" },
  { href: "/dashboard/notifications", key: "notifications" },
  { href: "/dashboard/profile", key: "profile" },
] as const;

// Parametrlər menyuda yox, yuxarıdakı sətirdə (Çıxışın yanında) durur: menyu bir sətrə sığsın
const SETTINGS = { href: "/dashboard/settings", key: "settings" } as const;

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();
  // Başlığın bütün məlumatı bir anda istənilir: lokal bazada sorğular növbəyə düzülür,
  // ardıcıl gözləmək hər keçidə əlavə onlarla millisaniyə yazırdı.
  const [locale, pending, memberships, impersonating] = await Promise.all([
    getLocale(),
    db.order.count({ where: { profileId: profile.id, status: "PENDING_APPROVAL" } }),
    workspacesFor(profile.actor.id),
    isImpersonating(),
  ]);
  const t = getDictionary(locale).panel;

  // Rolu görmədiyi bölmələr menyuda göstərilmir
  const nav = NAV.filter((item) => {
    const permission = NAV_PERMISSION[item.href];
    if (!permission) return true;
    if (permission === "team") return profile.isOwner;
    return can(profile.role, permission);
  });

  // İş sahələri: öz səhifəsi + aktiv üzvlüklər
  const own = profile.isOwner ? { profileId: profile.id, username: profile.username, displayName: profile.displayName, role: "OWNER", isOwn: true } : null;
  const workspaces = [
    ...(own ? [own] : memberships.filter((w) => w.role === "OWNER").map((w) => ({ ...w, isOwn: true }))),
    ...memberships.filter((w) => w.role !== "OWNER" && w.status === "ACTIVE").map((w) => ({ ...w, isOwn: false })),
  ].map((w) => ({ profileId: w.profileId, username: w.username, displayName: w.displayName, role: w.role, isOwn: w.isOwn, isCurrent: w.profileId === profile.id }));
  const brand = (profile.theme as { primary?: string } | null)?.primary;

  return (
    <div className="panel" style={{ "--brand": brand } as React.CSSProperties}>
      {impersonating && (
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-violet-700 px-4 py-2 text-sm text-white max-md:text-xs">
          {t.shell.impersonating.split("{user}")[0]}<strong>@{profile.username}</strong>{t.shell.impersonating.split("{user}")[1]}
          <form action={stopImpersonationAction}>
            <button className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-violet-700">{t.shell.backToAdmin}</button>
          </form>
        </div>
      )}
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3 max-md:py-2">
          <Link href="/dashboard" aria-label={t.shell.panel}>
            <Logo />
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <WorkspaceSwitcher workspaces={workspaces} roleLabels={ROLE_LABELS} />
            {profile.user.role !== "USER" && (
              <Link href="/admin" className="rounded-full bg-gray-900 px-3 py-1 text-xs font-semibold text-white max-md:py-2">
                {t.shell.admin}
              </Link>
            )}
            <Link href={`/${profile.username}`} target="_blank" className="hidden text-gray-600 sm:inline">
              /{profile.username} ↗
            </Link>
            <form action={logout} className="max-md:hidden">
              <button className="text-gray-500 hover:text-gray-900">{t.shell.logout}</button>
            </form>
            {/* Parametrlər sətrin ən sağında: menyu bir sətirdə qalır, ikon isə göz önündədir */}
            {can(profile.role, "account") && (
              <Link
                href={SETTINGS.href}
                title={t.nav[SETTINGS.key]}
                className="grid h-9 w-9 place-items-center max-md:h-11 max-md:w-11 rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
              >
                <Settings size={18} aria-hidden />
                <span className="sr-only">{t.nav[SETTINGS.key]}</span>
              </Link>
            )}
          </div>
        </div>
        <nav className="mx-auto hidden max-w-4xl flex-wrap gap-x-1 gap-y-0.5 px-4 pb-2 text-sm md:flex">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="whitespace-nowrap rounded-full px-3 py-1.5 hover:bg-gray-100">
              {t.nav[item.key]}
              {item.href === "/dashboard/orders" && pending > 0 && (
                <span className="ml-1 rounded-full bg-[var(--brand)] px-1.5 text-xs text-white">{pending}</span>
              )}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6 max-md:pb-28 max-md:pt-4">
        <BackButton hideOn={["/dashboard"]} hideOnMobile={["/dashboard/orders", "/dashboard/invoices", "/dashboard/services"]} label={t.analytics.back} className="-ml-2 mb-3 max-md:mb-1" />
        {children}
      </main>
      <BottomNav
        moreLabel={t.shell.more}
        items={nav.map((item) => ({ href: item.href, label: t.nav[item.key], badge: item.href === "/dashboard/orders" ? pending : undefined }))}
        more={
          <>
            <Link href={`/${profile.username}`} target="_blank" className="inline-flex min-h-11 min-w-0 items-center truncate text-gray-700">
              /{profile.username} ↗
            </Link>
            {can(profile.role, "account") && (
              <Link href={SETTINGS.href} className="inline-flex min-h-11 items-center text-gray-700">
                {t.nav[SETTINGS.key]}
              </Link>
            )}
            <form action={logout}>
              <button className="min-h-11 text-gray-500">{t.shell.logout}</button>
            </form>
          </>
        }
      />
    </div>
  );
}
