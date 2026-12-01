import { CalendarOff, Phone } from "lucide-react";
import { ActionForm } from "@/components/ActionForm";
import { DateFieldInput } from "@/components/DateField";
import { Card, inputClass } from "@/components/ui";
import { requirePageAccess } from "@/lib/auth";
import { parseTime } from "@/lib/booking";
import { db } from "@/lib/db";
import { formatPhone } from "@/lib/phone";
import { AddBookingForm } from "./AddBookingForm";
import { BookingCalendar } from "./BookingCalendar";
import { blockSlot, unblockSlot } from "./actions";

const dateTime = (d: Date) =>
  d.toLocaleString("az-AZ", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

const hhmm = (d: Date) => d.toLocaleTimeString("az-AZ", { hour: "2-digit", minute: "2-digit" });

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

const todayIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function BookingPage({ searchParams }: { searchParams: SearchParams }) {
  const profile = await requirePageAccess("services");
  const sp = await searchParams;
  const today = new Date();

  // Reqeksdə tutma qrupu olmadan monthParam[1] həmişə undefined idi — ay seçimi NaN-a düşürdü
  const monthParam = typeof sp.month === "string" ? /^(\d{4})-(\d{2})$/.exec(sp.month) : null;
  const year = monthParam ? Number(monthParam[1]) : today.getFullYear();
  const month = monthParam ? Number(monthParam[2]) - 1 : today.getMonth();

  // Gün seçilməyibsə: göstərilən ay cari aydırsa bu gün, deyilsə həmin ayın 1-i
  const dayParam =
    typeof sp.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.day)
      ? sp.day
      : year === today.getFullYear() && month === today.getMonth()
        ? todayIso(today)
        : `${year}-${String(month + 1).padStart(2, "0")}-01`;
  const [dy, dm, dd] = dayParam.split("-").map(Number);
  const selectedDay = new Date(dy, dm - 1, dd);
  const selectedDayEnd = new Date(selectedDay.getTime() + 86_400_000);

  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 1);

  const [blocks, services, monthOrders, dayBookings] = await Promise.all([
    db.blockedSlot.findMany({ where: { profileId: profile.id, end: { gte: new Date() } }, orderBy: { start: "asc" }, take: 20 }),
    db.service.findMany({ where: { profileId: profile.id, isActive: true }, select: { id: true, title: true }, orderBy: { position: "asc" } }),
    db.order.findMany({
      where: {
        profileId: profile.id,
        status: { not: "REJECTED" },
        OR: [{ scheduledAt: { gte: monthStart, lt: monthEnd } }, { scheduledAt: null, createdAt: { gte: monthStart, lt: monthEnd } }],
      },
      select: {
        createdAt: true,
        scheduledAt: true,
        scheduledEndAt: true,
        service: { select: { bookingEnabled: true, workStart: true, workEnd: true } },
      },
    }),
    db.order.findMany({
      where: { profileId: profile.id, status: { not: "REJECTED" }, scheduledAt: { gte: selectedDay, lt: selectedDayEnd } },
      orderBy: { scheduledAt: "asc" },
      select: {
        id: true,
        customerName: true,
        customerPhone: true,
        scheduledAt: true,
        status: true,
        addedBySeller: true,
        service: { select: { title: true } },
      },
    }),
  ]);

  // Aylıq təqvim: dashboard-dakı ilə eyni məntiq, bu səhifədə göstərilən aya görə (FR-REZ-09/12)
  const byDay = new Map<number, { orders: number; minutes: number; start: number; end: number; bookable: boolean }>();
  for (const o of monthOrders) {
    const day = (o.scheduledAt ?? o.createdAt).getDate();
    const entry = byDay.get(day) ?? { orders: 0, minutes: 0, start: Infinity, end: -Infinity, bookable: false };
    entry.orders += 1;
    if (o.scheduledAt && o.scheduledEndAt) entry.minutes += (o.scheduledEndAt.getTime() - o.scheduledAt.getTime()) / 60000;
    if (o.service?.bookingEnabled) {
      entry.bookable = true;
      entry.start = Math.min(entry.start, parseTime(o.service.workStart) ?? 540);
      entry.end = Math.max(entry.end, parseTime(o.service.workEnd) ?? 1080);
    }
    byDay.set(day, entry);
  }
  const load = [...byDay.entries()].map(([day, v]) => ({ day, orders: v.orders, full: v.bookable && v.end > v.start && v.minutes >= v.end - v.start }));

  const withoutDuration = await db.service.count({ where: { profileId: profile.id, isActive: true, bookingEnabled: true, durationMin: null } });

  const dayLabel = selectedDay.toLocaleDateString("az-AZ", { day: "numeric", month: "long", weekday: "long" });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Rezervasiya</h1>
        <p className="text-sm text-gray-500">Aylıq təqvim, gün üzrə bronlar və başqa kanaldan gələn müştərilər.</p>
      </div>

      {withoutDuration > 0 && (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {withoutDuration} xidmətdə rezervasiya açıqdır, amma seans müddəti yazılmayıb — onlar üçün 60 dəqiqə sayılır. Xidmətin səhifəsindən dəqiqləşdirə bilərsiniz.
        </p>
      )}

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <BookingCalendar year={year} month={month} selectedDay={dayParam} load={load} today={today} />

        <Card className="min-w-0 flex-1">
          <h2 className="mb-4 font-semibold capitalize">{dayLabel}</h2>

          {dayBookings.length === 0 ? (
            <p className="text-sm text-gray-500">Bu gün bron yoxdur.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-gray-100 border-y border-gray-100">
              {dayBookings.map((b) => (
                <li key={b.id} className="flex items-center gap-3 py-3">
                  <span className="w-12 shrink-0 text-sm font-semibold tabular-nums">{b.scheduledAt ? hhmm(b.scheduledAt) : "—"}</span>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gray-100 text-[11px] font-medium text-gray-600" aria-hidden>
                    {initials(b.customerName)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{b.customerName}</span>
                    {(b.service?.title || b.customerPhone) && (
                      <span className="mt-0.5 flex items-center gap-1 truncate text-xs text-gray-500">
                        {b.service?.title}
                        {b.service?.title && b.customerPhone && " · "}
                        {b.customerPhone && (
                          <a href={`tel:${b.customerPhone}`} className="inline-flex items-center gap-1 hover:text-[var(--brand)]">
                            <Phone size={11} aria-hidden /> {formatPhone(b.customerPhone)}
                          </a>
                        )}
                      </span>
                    )}
                  </span>
                  {b.addedBySeller && (
                    <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">əl ilə</span>
                  )}
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      b.status === "APPROVED" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {b.status === "APPROVED" ? "Təsdiqlənib" : "Gözləyir"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <AddBookingForm services={services} defaultDay={dayParam} />

      <Card title="Bağlı vaxtlar">
        <p className="mb-4 text-sm text-gray-500">Məzuniyyət, şəxsi iş və ya dolu gün — bu aralıqlarda müştəri slot görməyəcək.</p>
        <ActionForm action={blockSlot} submitLabel="Vaxtı bağla" successMessage="Bağlandı" resetOnSuccess>
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto_1.2fr]">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-600">Tarix</span>
              <DateFieldInput name="day" required ariaLabel="Tarix" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-600">Başlama</span>
              <input name="start" type="time" defaultValue="09:00" className={inputClass} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-600">Bitmə</span>
              <input name="end" type="time" defaultValue="18:00" className={inputClass} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-600">Qeyd</span>
              <input name="note" maxLength={120} placeholder="Məs: həkim" className={inputClass} />
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" name="allDay" className="h-4 w-4 accent-[var(--brand)]" />
            Bütün günü bağla
          </label>
        </ActionForm>

        {blocks.length > 0 && (
          <ul className="mt-5 divide-y divide-gray-100 border-t border-gray-100">
            {blocks.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <CalendarOff size={16} className="shrink-0 text-gray-400" aria-hidden />
                  <span className="truncate">
                    {dateTime(b.start)} — {dateTime(b.end)}
                    {b.note && <span className="text-gray-500"> · {b.note}</span>}
                  </span>
                </span>
                <form action={unblockSlot.bind(null, b.id)}>
                  <button className="rounded-full px-3 py-1 text-xs text-red-600 transition hover:bg-red-50">Aç</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
