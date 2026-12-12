import { T } from "@/i18n/admin/client";
import { getTr } from "@/i18n/admin/server";
import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { secondaryButtonClass } from "@/components/ui";
import { ACTIVITY_LABELS } from "@/lib/activity";
import { maskDocument, requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { STATUS_LABEL, STATUS_STYLE } from "@/lib/invoice-status";
import { formatMoney } from "@/lib/money";
import { formatPhone } from "@/lib/phone";
import { categoryLabel } from "@/lib/services";
import { impersonate, setRole, setIdentityVerified, setServiceBlocked, unblockUser } from "../../actions";
import { ROLE_LABELS, STATUS_LABELS as MEMBER_STATUS_LABELS } from "@/lib/team";
import { ACTION_LABELS, Badge, PageTitle, PlanBadge, StatusBadge, date, dateTime, td, th } from "../../ui";
import { BlockForm, DeleteForm, EditForm, PasswordAdminForm, PlanForm } from "./forms";
import { QuickActions } from "./QuickActions";

export const metadata: Metadata = { title: "İstifadəçi" };

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-t border-gray-100 py-2.5 text-sm first:border-0">
      <dt className="text-gray-500">{label}</dt>
      <dd className="text-right font-medium text-gray-900">{children}</dd>
    </div>
  );
}

export default async function AdminUser({ params }: { params: Promise<{ id: string }> }) {
  const tr = await getTr();
  const admin = await requireAdmin();
  const { id } = await params;
  const user = await db.user.findUnique({
    where: { id },
    include: {
      subscription: true,
      profile: {
        include: {
          services: { orderBy: { position: "asc" } },
          invoices: { orderBy: { issuedAt: "desc" }, take: 8 },
          _count: { select: { orders: true, invoices: true, events: true } },
        },
      },
      _count: { select: { sessions: true } },
    },
  });
  if (!user) notFound();

  const [paid, logs, activity, members] = await Promise.all([
    user.profile ? db.invoice.groupBy({ by: ["currency"], where: { profileId: user.profile.id, status: "PAID" }, _sum: { totalQepik: true } }) : [],
    db.adminLog.findMany({ where: { targetId: id }, orderBy: { createdAt: "desc" }, take: 20 }),
    db.activityLog.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" }, take: 40 }),
    user.profile
      ? db.membership.findMany({
          where: { profileId: user.profile.id, role: { not: "OWNER" } },
          orderBy: [{ status: "asc" }, { invitedAt: "desc" }],
          select: { id: true, role: true, status: true, invitedEmail: true, acceptedAt: true, invitedAt: true, user: { select: { firstName: true, lastName: true, email: true } } },
        })
      : [],
  ]);
  // İstifadəçinin öz fəaliyyəti və adminlərin ona etdiyi dəyişikliklər bir zaman xəttində
  const timeline = [
    ...activity.map((a) => ({ id: a.id, at: a.createdAt, admin: false, label: tr(ACTIVITY_LABELS[a.action] ?? a.action), details: a.details, meta: a.ip, warn: a.action === "login_failed" || a.action === "login_blocked" })),
    ...logs.map((l) => ({ id: l.id, at: l.createdAt, admin: true, label: tr(ACTION_LABELS[l.action] ?? l.action), details: l.details, meta: l.adminEmail, warn: false })),
  ]
    .sort((x, y) => y.at.getTime() - x.at.getTime())
    .slice(0, 40);
  const p = user.profile;
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ") || p?.displayName || user.email;
  const isSelf = user.id === admin.id;
  const isAdmin = user.role !== "USER";

  return (
    <div>
      <Link href="/admin/users" className="mb-3 inline-block text-sm text-gray-500 hover:text-gray-900"><T>← İstifadəçilər</T></Link>
      <PageTitle title={name ?? "—"} text={user.email ?? undefined}>
        <div className="flex items-center gap-2">
          <PlanBadge plan={user.subscription?.plan ?? "FREE"} />
          <StatusBadge blocked={Boolean(user.blockedAt)} admin={isAdmin} />
          {p && (
            <Link href={`/${p.username}`} target="_blank" className={`${secondaryButtonClass} gap-1.5`}><T>Səhifəyə bax</T>{" "}<ExternalLink size={14} aria-hidden />
            </Link>
          )}
        </div>
      </PageTitle>

      {user.blockedAt && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <span>
            <strong>{dateTime(user.blockedAt)}</strong>{" "}<T>bloklanıb. Səbəb:</T>{" "}{user.blockReason ?? "—"}
          </span>
          <form action={unblockUser.bind(null, user.id)}>
            <button className="rounded-md bg-white px-4 py-2 font-medium text-red-800 ring-1 ring-red-200 hover:bg-red-100"><T>Bloku götür</T></button>
          </form>
        </div>
      )}

      <QuickActions userId={user.id} plan={user.subscription?.plan ?? "FREE"} blocked={Boolean(user.blockedAt)} protectedUser={isAdmin || isSelf} sessions={user._count.sessions} />

      <div className="flex max-w-3xl flex-col gap-8">
          <section className="scroll-mt-20 border-t border-gray-200 pt-5">
            <h2 className="mb-2 text-sm font-semibold"><T>Məlumat</T></h2>
            <dl>
              <Row label={tr("Ad, soyad")}>{[user.firstName, user.lastName].filter(Boolean).join(" ") || "—"}</Row>
              <Row label={tr("Telefon")}>{user.phone ? formatPhone(user.phone) : "—"}</Row>
              <Row label={tr("Vətəndaşlıq")}>{user.citizenship === "AZ" ? tr("Azərbaycan") : user.citizenship === "FOREIGN" ? "Xarici" : "—"}</Row>
              <Row label={user.citizenship === "FOREIGN" ? "Pasport" : tr("FİN kod")}>
                <span className="tabular-nums">{maskDocument(user.finCode ?? user.passportNumber)}</span>
              </Row>
              <Row label={tr("Şəxsiyyət")}>
                {user.finCode || user.passportNumber ? (
                  <form action={setIdentityVerified.bind(null, user.id, !user.identityVerifiedAt)} className="inline-flex items-center gap-2">
                    <span>{user.identityVerifiedAt ? tr("Yoxlanıb") : tr("Yoxlanmayıb")}</span>
                    <button className="rounded-md border border-gray-300 px-3 py-0.5 text-xs font-medium hover:border-gray-500">
                      {user.identityVerifiedAt ? tr("Təsdiqi götür") : tr("Təsdiqlə")}
                    </button>
                  </form>
                ) : (
                  tr("Sənəd nömrəsi yoxdur")
                )}
              </Row>
              <Row label={tr("Səhifə")}>{p ? `@${p.username} · ${p.displayName}` : "Profil yoxdur"}</Row>
              <Row label={tr("Kataloqda")}>{p ? (p.showInCatalog ? tr("Görünür") : tr("Gizlədib")) : "—"}</Row>
              <Row label={tr("Qeydiyyat")}>{dateTime(user.createdAt)}</Row>
              <Row label={tr("Açıq sessiya")}>{user._count.sessions}</Row>
            </dl>
          </section>

          <section id="duzelis" className="scroll-mt-20 border-t border-gray-200 pt-5">
            <h2 className="mb-2 text-sm font-semibold"><T>Məlumatları dəyiş</T></h2>
            <EditForm
              userId={user.id}
              hasProfile={Boolean(p)}
              values={{
                firstName: user.firstName ?? "",
                lastName: user.lastName ?? "",
                email: user.email ?? "",
                phone: user.phone ? formatPhone(user.phone) : "",
                username: p?.username ?? "",
                displayName: p?.displayName ?? "",
                profession: p?.profession ?? "",
                city: p?.city ?? "",
              }}
            />
          </section>

          {p && (
            <section className="scroll-mt-20 border-t border-gray-200 pt-5">
              <h2 className="mb-2 text-sm font-semibold"><T>Statistika</T></h2>
              <dl>
                <Row label={tr("Sifarişlər")}>{p._count.orders}</Row>
                <Row label={tr("Fakturalar")}>{p._count.invoices}</Row>
                <Row label={tr("Ödənilmiş (cəmi)")}>{paid.length ? paid.map((r) => formatMoney(r._sum.totalQepik ?? 0, r.currency)).join(" + ") : "—"}</Row>
                <Row label={tr("Səhifə hadisələri")}>{p._count.events}</Row>
              </dl>
            </section>
          )}

          {p && (
            <section className="scroll-mt-20 border-t border-gray-200 pt-5">
              <h2 className="mb-2 text-sm font-semibold"><T>Xidmətlər (</T>{p.services.length})</h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <tbody>
                    {p.services.map((s) => (
                      <tr key={s.id} className="border-t border-gray-100">
                        <td className={td}>
                          <span className="font-medium">{s.title}</span>
                          <span className="block text-xs text-gray-500">{tr(categoryLabel(s.category) ?? "Kateqoriyasız")}</span>
                        </td>
                        <td className={`${td} tabular-nums`}>{s.priceType === "FIXED" && s.amountQepik !== null ? formatMoney(s.amountQepik, s.currency) : tr("Razılaşma ilə")}</td>
                        <td className={td}>
                          {s.blocked ? (
                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800"><T>Bloklanıb</T></span>
                          ) : s.isActive ? (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800"><T>Aktiv</T></span>
                          ) : (
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600"><T>Satıcı gizlədib</T></span>
                          )}
                        </td>
                        <td className={`${td} text-right`}>
                          <form action={setServiceBlocked.bind(null, s.id, !s.blocked)}>
                            <button className="text-xs font-medium text-gray-600 underline-offset-2 hover:text-gray-900 hover:underline">{s.blocked ? tr("Bərpa et") : "Blokla"}</button>
                          </form>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!p.services.length && <p className="text-sm text-gray-500"><T>Xidmət yoxdur.</T></p>}
            </section>
          )}

          {p && (
            <section className="scroll-mt-20 border-t border-gray-200 pt-5">
              <h2 className="mb-2 text-sm font-semibold"><T>Son fakturalar</T></h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead>
                    <tr className="border-t border-gray-100">
                      <th className={th}><T>Nömrə</T></th>
                      <th className={th}><T>Müştəri</T></th>
                      <th className={`${th} text-right`}><T>Məbləğ</T></th>
                      <th className={th}><T>Status</T></th>
                      <th className={`${th} text-right`}><T>Tarix</T></th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {p.invoices.map((i) => (
                      <tr key={i.id} className="border-t border-gray-100">
                        <td className={`${td} tabular-nums text-xs`}>{i.number}</td>
                        <td className={td}>{i.customerName}</td>
                        <td className={`${td} text-right`}>{formatMoney(i.totalQepik, i.currency)}</td>
                        <td className={td}>
                          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[i.status]}`}>{tr(STATUS_LABEL[i.status])}</span>
                        </td>
                        <td className={`${td} text-right text-xs text-gray-500`}>{date(i.issuedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!p.invoices.length && <p className="text-sm text-gray-500"><T>Faktura yoxdur.</T></p>}
            </section>
          )}

          {p && members.length > 0 && (
            <section className="scroll-mt-20 border-t border-gray-200 pt-5">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-semibold"><T>Komanda (</T>{members.length})</h2>
                <Link href={`/admin/team?q=${encodeURIComponent(p.username)}`} className="text-sm text-gray-500 hover:text-gray-900"><T>Komanda bölməsində →</T></Link>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-t border-gray-100">
                    <th className={th}><T>Üzv</T></th>
                    <th className={th}><T>Rol</T></th>
                    <th className={th}><T>Status</T></th>
                    <th className={`${th} text-right`}><T>Tarix</T></th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.id} className="border-t border-gray-100">
                      <td className={td}>
                        {[m.user?.firstName, m.user?.lastName].filter(Boolean).join(" ") || m.invitedEmail}
                        <span className="block text-xs text-gray-500">{m.user?.email ?? m.invitedEmail}</span>
                      </td>
                      <td className={td}>{tr(ROLE_LABELS[m.role])}</td>
                      <td className={td}>
                        <Badge tone={m.status === "ACTIVE" ? "success" : m.status === "SUSPENDED" ? "neutral" : "warning"}>{tr(MEMBER_STATUS_LABELS[m.status])}</Badge>
                      </td>
                      <td className={`${td} text-right text-xs text-gray-500`}>{date(m.acceptedAt ?? m.invitedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          <section id="fealiyyet" className="scroll-mt-20 border-t border-gray-200 pt-5">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-semibold"><T>Fəaliyyət və jurnal</T></h2>
              <Link href={`/admin/logs?tab=activity&user=${user.id}`} className="text-sm text-gray-500 hover:text-gray-900"><T>Hamısı →</T></Link>
            </div>
            {timeline.length ? (
              <ol className="mt-3">
                {timeline.map((e) => (
                  <li key={e.id} className="flex gap-3 border-b border-gray-100 py-2 text-sm">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${e.admin ? "bg-gray-900" : e.warn ? "bg-red-500" : "bg-gray-300"}`} aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p>
                        <span className="font-medium">{e.label}</span>
                        {e.admin && <span className="ml-1.5 text-xs font-medium text-gray-500"><T>admin</T></span>}
                        {e.details && <span className="text-gray-600"> · {e.details}</span>}
                      </p>
                      <p className="text-xs text-gray-400">
                        {dateTime(e.at)}
                        {e.meta && ` · ${e.meta}`}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-gray-500"><T>Hələ qeyd yoxdur.</T></p>
            )}
          </section>
          <section className="scroll-mt-20 border-t border-gray-200 pt-5">
            <h2 className="mb-2 text-sm font-semibold"><T>Tarifi seç</T></h2>
            <p className="mb-3 text-xs text-gray-500"><T>İstənilən tarifə birbaşa keçirmək üçün</T></p>
            <PlanForm userId={user.id} plan={user.subscription?.plan ?? "FREE"} />
          </section>

          {(!isAdmin || admin.role === "SUPER_ADMIN") && !isSelf && (
            <section className="scroll-mt-20 border-t border-gray-200 pt-5">
              <h2 className="mb-2 text-sm font-semibold"><T>Şifrə</T></h2>
              <PasswordAdminForm userId={user.id} />
            </section>
          )}

          {admin.role === "SUPER_ADMIN" && !isSelf && (
            <section className="scroll-mt-20 border-t border-gray-200 pt-5">
              <h2 className="mb-2 text-sm font-semibold"><T>Super admin</T></h2>
              <p className="mb-3 text-xs text-gray-500"><T>Rol dəyişəndə istifadəçi bütün cihazlardan çıxarılır.</T></p>
              <div className="flex flex-wrap gap-2">
                {(["USER", "ADMIN", "SUPER_ADMIN"] as const).map((r) => (
                  <form key={r} action={setRole.bind(null, user.id, r)}>
                    <button disabled={user.role === r} className={`rounded-md px-3 py-1.5 text-xs font-medium ${user.role === r ? "bg-gray-900 text-white" : "border border-gray-300 hover:border-gray-600"}`}>
                      {r === "USER" ? tr("İstifadəçi") : r === "ADMIN" ? "Admin" : "Super admin"}
                    </button>
                  </form>
                ))}
              </div>
              {p && !isAdmin && !user.blockedAt && (
                <form action={impersonate.bind(null, user.id)} className="mt-4 border-t border-gray-100 pt-4">
                  <button className="w-full rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"><T>İstifadəçi kimi daxil ol</T></button>
                  <p className="mt-2 text-xs text-gray-500"><T>Onun panelini onun gözü ilə görürsünüz (dəstək üçün). 2 saat etibarlıdır, jurnala yazılır.</T></p>
                </form>
              )}
            </section>
          )}

          {!isAdmin && !isSelf && (
            <>
              {!user.blockedAt && (
                <section id="bloklama" className="scroll-mt-20 border-t border-gray-200 pt-5">
                  <h2 className="mb-2 text-sm font-semibold"><T>Bloklama</T></h2>
                  <BlockForm userId={user.id} />
                </section>
              )}
              <section className="scroll-mt-20 border-t border-gray-200 pt-5">
                <h2 className="mb-2 text-sm font-semibold text-red-700"><T>Hesabı sil</T></h2>
                <DeleteForm userId={user.id} email={user.email ?? ""} />
              </section>
            </>
          )}

      </div>
    </div>
  );
}
