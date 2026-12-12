"use client";

import { useEffect, useRef, useState } from "react";
import { Appear } from "@/components/landing/Appear";
import { SectionTitle } from "@/components/landing/SectionTitle";
import type { Dict } from "@/i18n/server";

// Hər ssenari bir müddət ekranda qalır, sonra incə fade ilə növbətiyə keçir.
// Hover/fokusda dayanır (WCAG 2.2.2) və hərəkətə üstünlük verməyənlərdə heç
// fırlanmır — ilk ssenari sabit qalır. Kartı siçanla sağa/sola sürükləmək eyni
// keçidi əl ilə tətikləyir (görünən ox düymələri yoxdur).
const ROTATE_MS = 7000;
const FADE_MS = 300;
const SWIPE_THRESHOLD = 40;

export function OrderStory({ t }: { t: Dict["orderStory"] }) {
  const scenarios = t.scenarios;
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const paused = useRef(false);

  const step = (dir: 1 | -1) => {
    setVisible(false);
    window.setTimeout(() => {
      setIndex((i) => (i + dir + scenarios.length) % scenarios.length);
      setVisible(true);
    }, FADE_MS);
  };

  useEffect(() => {
    if (scenarios.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const id = setInterval(() => {
      if (!paused.current) step(1);
    }, ROTATE_MS);

    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenarios.length]);

  const scenario = scenarios[index];
  const pause = () => (paused.current = true);
  const resume = () => (paused.current = false);
  const dragStartX = useRef<number | null>(null);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartX.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(delta) > SWIPE_THRESHOLD) step(delta < 0 ? 1 : -1);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <SectionTitle eyebrow={t.eyebrow} title={t.title} />

      <Appear
        onMouseEnter={pause}
        onMouseLeave={resume}
        onFocus={pause}
        onBlur={resume}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        style={{ touchAction: "pan-y" }}
        className="relative mt-12 max-md:mt-6 max-md:px-4 max-md:py-5 cursor-grab overflow-hidden rounded-3xl border border-gray-200 bg-white px-6 py-10 active:cursor-grabbing sm:px-12 sm:py-14 dark:border-white/10 dark:bg-white/[0.02]"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute -right-2 -top-8 select-none font-display text-[6rem] font-extrabold leading-none tracking-tight text-[var(--brand)]/[0.07] sm:-top-10 sm:text-[9rem] dark:text-[var(--brand)]/[0.12]"
        >
          {scenario.timeline[scenario.timeline.length - 1].time}
        </span>

        <div className={`relative select-none transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}>
          <div className="flex flex-col gap-1.5 text-sm text-gray-500 dark:text-gray-400">
            {scenario.timeline.map((item) => (
              <p key={item.time} className="tabular-nums">
                <span className="font-semibold text-gray-700 dark:text-gray-200">{item.time}</span> {item.text}
              </p>
            ))}
          </div>

          <p className="mt-7 max-w-xl text-pretty font-display text-2xl max-md:mt-4 max-md:text-lg font-bold leading-snug sm:text-3xl">“{scenario.quote.text}”</p>
          <p className="mt-3 text-xs font-medium text-gray-400 dark:text-gray-500">— {scenario.quote.author}</p>

          <div className="mt-10 flex flex-wrap gap-x-10 gap-y-4 max-md:mt-5 max-md:gap-x-6">
            {scenario.miniStats.map((s) => (
              <div key={s.label}>
                <p className="font-display text-xl font-bold text-[var(--brand)] sm:text-2xl">{s.value}</p>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {scenarios.length > 1 && (
          <div className="relative mt-8 max-md:mt-4 flex items-center justify-center gap-1.5" aria-hidden>
            {scenarios.map((s, i) => (
              <span key={s.quote.author} className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? "w-5 bg-[var(--brand)]" : "w-1.5 bg-gray-200 dark:bg-white/15"}`} />
            ))}
          </div>
        )}
      </Appear>
    </div>
  );
}
