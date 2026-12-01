import Link from "next/link";

export type DayLoad = { day: number; orders: number; full: boolean };

const WEEKDAYS = ["B.e", "Ç.a", "Ç", "C.a", "C", "Ş", "B"];
const MONTHS = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "İyun", "İyul", "Avqust", "Sentyabr", "Oktyabr", "Noyabr", "Dekabr"];

const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/**
 * Ay keçidi olan aylıq təqvim: gün seçiləndə /dashboard/booking?month=&day= ilə eyni
 * səhifədə sağdakı gün siyahısı dəyişir (panelin ana səhifəsindəki təqvimdən fərqli olaraq,
 * bura hər hansı aya keçmək və gün seçmək üçündür).
 */
export function BookingCalendar({
  year,
  month,
  selectedDay,
  load,
  today,
}: {
  year: number;
  month: number;
  selectedDay: string;
  load: DayLoad[];
  today: Date;
}) {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  const byDay = new Map(load.map((d) => [d.day, d]));
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;
  const totalOrders = load.reduce((sum, d) => sum + d.orders, 0);

  const prevMonth = new Date(year, month - 1, 1);
  const nextMonth = new Date(year, month + 1, 1);
  const monthHref = (d: Date) => `/dashboard/booking?month=${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

  return (
    <div className="w-full max-w-[26rem] shrink-0 rounded-2xl border border-gray-200 bg-white p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <Link href={monthHref(prevMonth)} className="grid h-7 w-7 place-items-center rounded-lg text-gray-500 transition hover:bg-gray-100" aria-label="Əvvəlki ay">
          ‹
        </Link>
        <h2 className="font-semibold capitalize">
          {MONTHS[month]} {year}
        </h2>
        <Link href={monthHref(nextMonth)} className="grid h-7 w-7 place-items-center rounded-lg text-gray-500 transition hover:bg-gray-100" aria-label="Növbəti ay">
          ›
        </Link>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-gray-400">
        {WEEKDAYS.map((w) => (
          <span key={w} className="py-1">
            {w}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: offset }, (_, i) => (
          <span key={`pad-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const dayIso = iso(year, month, day);
          const entry = byDay.get(day);
          const isToday = isCurrentMonth && today.getDate() === day;
          const isSelected = dayIso === selectedDay;
          const tone = entry?.full
            ? "bg-[var(--brand)] text-white hover:opacity-90"
            : entry
              ? "bg-[var(--brand)]/10 text-[var(--brand)] hover:bg-[var(--brand)]/20"
              : "text-gray-600 hover:bg-gray-100";
          return (
            <Link
              key={day}
              href={`/dashboard/booking?month=${year}-${String(month + 1).padStart(2, "0")}&day=${dayIso}`}
              className={`relative grid h-9 place-items-center rounded-lg text-sm transition ${tone} ${
                isSelected ? "ring-2 ring-gray-900 ring-offset-1" : isToday ? "ring-1 ring-gray-300" : ""
              }`}
              title={entry ? `${entry.orders} bron` : "Boşdur"}
            >
              {day}
              {entry && !entry.full && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-[var(--brand)]" aria-hidden />}
            </Link>
          );
        })}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-gray-100" aria-hidden /> Boş
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-[var(--brand)]/10" aria-hidden /> Bron var
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-[var(--brand)]" aria-hidden /> Dolu
        </li>
      </ul>
      <p className="mt-2 text-xs text-gray-400">{totalOrders} bron bu ay</p>
    </div>
  );
}
