"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";

// Telefonda açılıb-bağlanan bölmə; 768px-dən yuxarıda həmişə açıqdır və düymə görünmür.
// Məzmun DOM-da qalır: bağlı bölmədəki forma sahələri də göndərilir.
export function Fold({ summary, children, open = false, className = "" }: { summary: React.ReactNode; children: React.ReactNode; open?: boolean; className?: string }) {
  const [shown, setShown] = useState(open);
  return (
    <div className={className}>
      <button type="button" aria-expanded={shown} onClick={() => setShown(!shown)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left font-semibold md:hidden">
        <span className="flex min-w-0 items-center gap-2">{summary}</span>
        <ChevronDown size={18} className={`shrink-0 text-gray-400 transition-transform ${shown ? "rotate-180" : ""}`} aria-hidden />
      </button>
      <div className={shown ? "max-md:pt-3" : "max-md:hidden"}>{children}</div>
    </div>
  );
}
