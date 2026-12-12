"use client";

import { LoaderCircle, Search, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { DateField } from "@/components/DateField";
import { Select } from "@/components/Select";

export type FilterField =
  | { type: "search"; name: string; placeholder: string }
  | { type: "select"; name: string; label: string; options: { value: string; label: string }[] }
  | { type: "date"; name: string; label: string };

const control = "h-10 rounded-md border border-gray-300 bg-white text-sm outline-none transition hover:border-gray-400 focus:border-gray-900 focus:ring-2 focus:ring-[var(--brand)]/20";

// Filtrlər URL-də saxlanılır: səhifə yenilənəndə və ya link paylaşılanda itmir.
// `labels` verilməyəndə Azərbaycan dili işlədilir (admin panel hələ AZ-dir)
export function FilterBar({
  fields,
  total,
  labels = { all: "hamısı", results: "{n} nəticə" },
}: {
  fields: FilterField[];
  total: number;
  labels?: { all: string; results: string; clear?: string; filters?: string };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const search = fields.find((f) => f.type === "search");
  const [query, setQuery] = useState(search ? (params.get(search.name) ?? "") : "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function apply(name: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    startTransition(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  const active = fields.some((f) => params.get(f.name));
  // Telefonda seçimlər düymə arxasında yığılır; düymədəki rəqəm aktiv filtrlərin sayıdır
  const [open, setOpen] = useState(false);
  const filterCount = fields.filter((f) => f.type !== "search" && params.get(f.name)).length;
  const collapsible = Boolean(search) && fields.length > 1;

  return (
    <div className="mb-5 flex flex-col gap-3">
      {search && (
        <div className="flex gap-2">
        <label className="relative block min-w-0 flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              clearTimeout(timer.current);
              const value = e.target.value.trim();
              timer.current = setTimeout(() => apply(search.name, value), 300);
            }}
            placeholder={search.placeholder}
            aria-label={search.placeholder}
            className={`${control} w-full pl-9 pr-3 max-md:h-11`}
          />
        </label>
        {collapsible && (
          <button
            type="button"
            aria-expanded={open}
            aria-label={labels.filters ?? "Filtr"}
            onClick={() => setOpen(!open)}
            className={`relative grid h-11 w-11 shrink-0 place-items-center rounded-md border bg-white md:hidden ${open || filterCount ? "border-[var(--brand)] text-[var(--brand)]" : "border-gray-300 text-gray-600"}`}
          >
            <SlidersHorizontal size={18} aria-hidden />
            {filterCount > 0 && <span className="absolute -right-1.5 -top-1.5 rounded-full bg-[var(--brand)] px-1.5 text-[11px] leading-4 text-white">{filterCount}</span>}
          </button>
        )}
        </div>
      )}
      <div className={`flex flex-wrap items-center gap-2 ${collapsible && !open ? "max-md:hidden" : ""}`}>
        {fields.map((f) =>
          f.type === "select" ? (
            <Select
              key={f.name}
              className="w-auto min-w-[9rem]"
              ariaLabel={f.label}
              value={params.get(f.name) ?? ""}
              onChange={(v) => apply(f.name, v)}
              options={[{ value: "", label: `${f.label}: ${labels.all}` }, ...f.options]}
            />
          ) : f.type === "date" ? (
            <label key={f.name} className="flex items-center gap-2 text-sm text-gray-500">
              {f.label}
              <DateField className="w-[10.5rem]" ariaLabel={f.label} value={params.get(f.name) ?? ""} onChange={(v) => apply(f.name, v)} />
            </label>
          ) : null,
        )}
        {active && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              startTransition(() => router.replace(pathname, { scroll: false }));
            }}
            className="inline-flex h-10 items-center gap-1 rounded-md px-3 text-sm font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-900"
          >
            <X size={15} aria-hidden /> {labels.clear ?? "Təmizlə"}
          </button>
        )}
        <span className="ml-auto inline-flex h-10 items-center gap-2 px-2 text-sm text-gray-400">
          {pending && <LoaderCircle size={15} className="animate-spin" aria-hidden />}
          {labels.results.replace("{n}", String(total))}
        </span>
      </div>
    </div>
  );
}
