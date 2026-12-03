import { Appear } from "@/components/landing/Appear";
import { SectionTitle } from "@/components/landing/SectionTitle";
import type { Dict } from "@/i18n/server";

export function OrderStory({ t }: { t: Dict["orderStory"] }) {
  return (
    <div className="mx-auto max-w-2xl">
      <SectionTitle eyebrow={t.eyebrow} title={t.title} text={t.text} />

      <Appear stagger={0.08} className="mt-12 flex flex-col gap-2">
        {t.timeline.map((step, i) => {
          const last = i === t.timeline.length - 1;
          return (
            <div
              key={step.time}
              className={`flex gap-4 rounded-xl px-4 py-3 text-sm ${
                last
                  ? "bg-[var(--brand)]/10 font-semibold text-gray-900 dark:bg-[var(--brand)]/15 dark:text-gray-100"
                  : "bg-gray-50 text-gray-700 dark:bg-white/[0.03] dark:text-gray-300"
              }`}
            >
              <span className={`w-12 shrink-0 tabular-nums ${last ? "text-[var(--brand)]" : "text-gray-400 dark:text-gray-500"}`}>{step.time}</span>
              <span>{step.text}</span>
            </div>
          );
        })}

        <div className="my-4 rounded-2xl bg-gradient-to-br from-violet-600 via-fuchsia-600 to-pink-600 px-6 py-7 text-center text-white shadow-xl shadow-violet-500/30">
          <p className="text-lg font-bold leading-snug">“{t.quote.text}”</p>
          <p className="mt-2 text-xs font-medium uppercase tracking-wide text-white/75">— {t.quote.author}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {t.miniStats.map((s) => (
            <div key={s.label} className="rounded-xl bg-[var(--brand)]/5 p-4 text-center dark:bg-[var(--brand)]/10">
              <p className="font-display text-2xl font-bold text-[var(--brand)] sm:text-3xl">{s.value}</p>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{s.label}</p>
            </div>
          ))}
        </div>
      </Appear>
    </div>
  );
}
