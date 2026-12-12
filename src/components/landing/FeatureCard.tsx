"use client";

import { useState } from "react";

// Üzərinə gəlindikdən sonra başlıq/mətn açıq qalır — səhifə yenilənənə qədər geri qapanmır.
// `icon` artıq server tərəfdə render olunmuş element kimi gəlir (server->client sərhədindən
// funksiya (ikon komponenti) keçirilə bilmir, yalnız hazır React node).
export function FeatureCard({ icon, title, text, lead }: { icon: React.ReactNode; title: string; text: string; lead?: boolean }) {
  const [revealed, setRevealed] = useState(false);
  const reveal = () => setRevealed(true);

  return (
    <div
      onMouseEnter={reveal}
      onFocus={reveal}
      onClick={reveal}
      tabIndex={0}
      className={`group flex h-full min-h-[200px] flex-col items-center justify-center rounded-2xl border p-7 text-center transition-colors duration-300 max-md:min-h-0 max-md:flex-row max-md:items-start max-md:justify-start max-md:gap-3 max-md:p-4 max-md:text-left ${
        lead
          ? "border-pink-200 bg-pink-50 hover:border-pink-400 sm:col-span-2 dark:border-pink-400/20 dark:bg-pink-500/[0.06]"
          : "border-gray-200 bg-white hover:border-violet-300 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-violet-400/30"
      }`}
    >
      <span className="shrink-0">{icon}</span>
      <div className="min-w-0">
      <h3
        className={`mt-5 font-semibold transition-all duration-300 max-md:mt-0 max-md:translate-y-0 max-md:text-base max-md:opacity-100 ${revealed ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"} ${lead ? "text-xl" : "text-lg"}`}
      >
        {title}
      </h3>
      <p
        className={`mt-2 select-none text-gray-600 transition-all delay-100 duration-300 max-md:mt-1 max-md:translate-y-0 max-md:text-sm max-md:opacity-100 dark:text-gray-400 ${revealed ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"} ${lead ? "max-w-md" : ""}`}
      >
        {text}
      </p>
      </div>
    </div>
  );
}
