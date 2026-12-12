import { T } from "@/i18n/admin/client";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { Plan } from "@/generated/prisma/client";
import { PLAN_NAMES } from "@/lib/plans";

export const card = "rounded-lg border border-gray-200 bg-white";
export const th = "border-b border-gray-200 px-3 py-2 text-left text-xs font-medium text-gray-500";
export const td = "px-3 py-2.5 align-middle";

export function PageTitle({ title, text, children }: { icon?: LucideIcon; title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">{title}</h1>
        {text && <p className="mt-1 text-sm text-gray-500">{text}</p>}
      </div>
      {children}
    </div>
  );
}

/** Səhifə bölməsi: başlıq və nazik xətt, əlavə çərçivə yoxdur. */
export function Section({ title, action, children, id, className = "" }: { title: string; action?: React.ReactNode; children: React.ReactNode; id?: string; className?: string }) {
  return (
    <section id={id} className={`scroll-mt-20 border-t border-gray-200 pt-5 ${className}`}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Tək rəqəm. Rəng yalnız diqqət tələb edəndə (xəbərdarlıq, təhlükə) işlənir. */
export function Kpi({
  label,
  value,
  hint,
  href,
  tone = "neutral",
  trend,
}: {
  icon?: LucideIcon;
  label: string;
  value: string;
  hint?: string;
  href?: string;
  tone?: "neutral" | "brand" | "money" | "warn" | "info" | "danger" | "violet";
  trend?: number;
}) {
  const color = tone === "danger" ? "text-red-700" : tone === "warn" ? "text-amber-700" : "text-gray-900";
  const body = (
    <>
      <span className="block text-sm text-gray-500">{label}</span>
      <span className="mt-1 flex items-baseline gap-2">
        <span className={`text-2xl font-semibold tabular-nums ${color}`}>{value}</span>
        {trend !== undefined && Number.isFinite(trend) && (
          <span className={`text-xs font-medium ${trend >= 0 ? "text-emerald-700" : "text-red-700"}`}>
            {trend >= 0 ? "+" : "−"}
            {Math.abs(Math.round(trend))}%
          </span>
        )}
      </span>
      {hint && <span className="mt-1 block text-xs text-gray-500">{hint}</span>}
    </>
  );
  return href ? (
    <Link href={href} className="block border-t border-gray-200 pt-3 hover:border-gray-900">
      {body}
    </Link>
  ) : (
    <div className="border-t border-gray-200 pt-3">{body}</div>
  );
}

// Bütün status/plan/kanal nişanları bu komponentdən keçir ki, admin boyu eyni görünsün
const BADGE_TONE = {
  neutral: "bg-gray-100 text-gray-700",
  success: "bg-emerald-100 text-emerald-800",
  warning: "bg-amber-100 text-amber-900",
  danger: "bg-red-100 text-red-800",
  info: "bg-sky-100 text-sky-800",
  violet: "bg-gray-100 text-gray-900",
  dark: "bg-gray-900 text-white",
} as const;

export function Badge({ tone = "neutral", children }: { tone?: keyof typeof BADGE_TONE; children: React.ReactNode }) {
  return <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium ${BADGE_TONE[tone]}`}>{children}</span>;
}

const PLAN_TONE: Record<Plan, keyof typeof BADGE_TONE> = { FREE: "neutral", PRO: "violet", PRO_MAX: "warning" };

export function PlanBadge({ plan }: { plan: Plan }) {
  return <Badge tone={PLAN_TONE[plan]}><T>{PLAN_NAMES[plan]}</T></Badge>;
}

export function StatusBadge({ blocked, admin }: { blocked: boolean; admin?: boolean }) {
  if (admin) return <Badge tone="dark"><T>Admin</T></Badge>;
  return blocked ? <Badge tone="danger"><T>Bloklanıb</T></Badge> : <Badge tone="success"><T>Aktiv</T></Badge>;
}

export const dateTime = (d: Date) =>
  `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
export const date = (d: Date) => dateTime(d).split(",")[0];

export function Pager({ page, pages, href }: { page: number; pages: number; href: (n: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav className="mt-4 flex items-center justify-end gap-2 text-sm" aria-label="Səhifələr">
      {page > 1 && (
        <Link href={href(page - 1)} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 hover:border-gray-500"><T>Əvvəlki</T></Link>
      )}
      <span className="text-gray-500">
        {page} / {pages}
      </span>
      {page < pages && (
        <Link href={href(page + 1)} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 hover:border-gray-500"><T>Növbəti</T></Link>
      )}
    </nav>
  );
}

// searchParams-dan yeni URL (səhifə nömrəsi dəyişəndə filtrlər qalsın)
export function hrefWith(path: string, sp: Record<string, string | string[] | undefined>, changes: Record<string, string | null>) {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v) next.set(k, v);
  for (const [k, v] of Object.entries(changes)) if (v) next.set(k, v);
  else next.delete(k);
  return `${path}${next.size ? `?${next}` : ""}`;
}

export const ACTION_LABELS: Record<string, string> = {
  plan_change: "Plan dəyişdi",
  coupon_create: "Endirim kodu yaratdı",
  coupon_update: "Endirim kodunu dəyişdi",
  coupon_toggle: "Endirim kodunu aktiv/deaktiv etdi",
  coupon_delete: "Endirim kodunu sildi",
  review_hide: "Rəyi gizlətdi",
  review_show: "Rəyi bərpa etdi",
  block: "Hesab bloklandı",
  unblock: "Blok götürüldü",
  delete_user: "Hesab silindi",
  service_block: "Xidmət bloklandı",
  service_unblock: "Xidmət bərpa edildi",
  logout_sessions: "Sessiyalar bağlandı",
  user_edit: "Məlumatlar dəyişdi",
  identity_verify: "Şəxsiyyət təsdiqləndi",
  identity_unverify: "Şəxsiyyət təsdiqi götürüldü",
  health_check_failed: "Sağlamlıq yoxlaması uğursuz oldu",
  password_set: "Şifrə dəyişdirildi",
  role_change: "Rol dəyişdi",
  impersonate: "İstifadəçi kimi daxil oldu",
  ai_settings: "AI ayarı dəyişdi",
  billing_confirm: "Ödəniş təsdiqləndi",
  billing_reject: "Ödəniş rədd edildi",
  membership_remove: "Komanda üzvünü çıxartdı",
};
