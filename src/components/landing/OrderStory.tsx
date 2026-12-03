"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Appear } from "@/components/landing/Appear";
import { SectionTitle } from "@/components/landing/SectionTitle";
import type { Dict } from "@/i18n/server";

// Hər ssenari bir müddət ekranda qalır, sonra incə fade ilə növbətiyə keçir.
// Hover/fokusda dayanır (WCAG 2.2.2) və hərəkətə üstünlük verməyənlərdə heç
// fırlanmır — ilk ssenari sabit qalır.
const ROTATE_MS = 7000;
const FADE_MS = 300;

export function OrderStory({ t }: { t: Dict["orderStory"] }) {
  const scenarios = t.scenarios;
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const paused = useRef(false);

  useEffect(() => {
    if (scenarios.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const id = setInterval(() => {
      if (paused.current) return;
      setVisible(false);
      window.setTimeout(() => {
        setIndex((i) => (i + 1) % scenarios.length);
        setVisible(true);
      }, FADE_MS);
    }, ROTATE_MS);

    return () => clearInterval(id);
  }, [scenarios.length]);

  const scenario = scenarios[index];
  const lastTime = scenario.timeline[scenario.timeline.length - 1].time;
  const pause = () => (paused.current = true);
  const resume = () => (paused.current = false);

  return (
    <div className="mx-auto max-w-3xl">
      <SectionTitle eyebrow={t.eyebrow} title={t.title} text={t.text} />

      <Appear
        onMouseEnter={pause}
        onMouseLeave={resume}
        onFocus={pause}
        onBlur={resume}
        className="relative mt-12 overflow-hidden rounded-3xl border border-gray-200 bg-white px-6 py-10 sm:px-12 sm:py-14 dark:border-white/10 dark:bg-white/[0.02]"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute -right-2 -top-8 select-none font-display text-[6rem] font-extrabold leading-none tracking-tight text-[var(--brand)]/[0.07] transition-opacity duration-300 sm:-top-10 sm:text-[9rem] dark:text-[var(--brand)]/[0.12]"
        >
          {lastTime}
        </span>

        <div className={`relative transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-gray-500 dark:text-gray-400">
            {scenario.timeline.map((step, i) => (
              <span key={step.time} className="flex items-center gap-2">
                <span className="tabular-nums">
                  <span className="font-semibold text-gray-700 dark:text-gray-200">{step.time}</span> {step.text}
                </span>
                {i < scenario.timeline.length - 1 && <ArrowRight size={14} strokeWidth={2} className="text-gray-300 dark:text-gray-600" aria-hidden />}
              </span>
            ))}
          </p>

          <p className="mt-7 max-w-xl text-pretty font-display text-2xl font-bold leading-snug sm:text-3xl">“{scenario.quote.text}”</p>
          <p className="mt-3 text-xs font-medium uppercase tracking-wide text-gray-400 dark:text-gray-500">— {scenario.quote.author}</p>

          <div className="mt-10 flex flex-wrap gap-x-10 gap-y-4 border-t border-gray-100 pt-7 dark:border-white/10">
            {scenario.miniStats.map((s) => (
              <div key={s.label}>
                <p className="font-display text-xl font-bold text-[var(--brand)] sm:text-2xl">{s.value}</p>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {scenarios.length > 1 && (
          <div className="relative mt-8 flex justify-center gap-1.5" aria-hidden>
            {scenarios.map((s, i) => (
              <span key={s.quote.author} className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? "w-5 bg-[var(--brand)]" : "w-1.5 bg-gray-200 dark:bg-white/15"}`} />
            ))}
          </div>
        )}
      </Appear>
    </div>
  );
}
