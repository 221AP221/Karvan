import { ArrowRight } from "lucide-react";
import { Appear } from "@/components/landing/Appear";
import { SectionTitle } from "@/components/landing/SectionTitle";
import type { Dict } from "@/i18n/server";

export function OrderStory({ t }: { t: Dict["orderStory"] }) {
  const lastTime = t.timeline[t.timeline.length - 1].time;

  return (
    <div className="mx-auto max-w-3xl">
      <SectionTitle eyebrow={t.eyebrow} title={t.title} text={t.text} />

      <Appear className="relative mt-12 overflow-hidden rounded-3xl border border-gray-200 bg-white px-6 py-10 sm:px-12 sm:py-14 dark:border-white/10 dark:bg-white/[0.02]">
        <span
          aria-hidden
          className="pointer-events-none absolute -right-2 -top-8 select-none font-display text-[6rem] font-extrabold leading-none tracking-tight text-[var(--brand)]/[0.07] sm:-top-10 sm:text-[9rem] dark:text-[var(--brand)]/[0.12]"
        >
          {lastTime}
        </span>

        <div className="relative">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-gray-500 dark:text-gray-400">
            {t.timeline.map((step, i) => (
              <span key={step.time} className="flex items-center gap-2">
                <span className="tabular-nums">
                  <span className="font-semibold text-gray-700 dark:text-gray-200">{step.time}</span> {step.text}
                </span>
                {i < t.timeline.length - 1 && <ArrowRight size={14} strokeWidth={2} className="text-gray-300 dark:text-gray-600" aria-hidden />}
              </span>
            ))}
          </p>

          <p className="mt-7 max-w-xl text-pretty font-display text-2xl font-bold leading-snug sm:text-3xl">“{t.quote.text}”</p>
          <p className="mt-3 text-xs font-medium uppercase tracking-wide text-gray-400 dark:text-gray-500">— {t.quote.author}</p>

          <div className="mt-10 flex flex-wrap gap-x-10 gap-y-4 border-t border-gray-100 pt-7 dark:border-white/10">
            {t.miniStats.map((s) => (
              <div key={s.label}>
                <p className="font-display text-xl font-bold text-[var(--brand)] sm:text-2xl">{s.value}</p>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </Appear>
    </div>
  );
}
