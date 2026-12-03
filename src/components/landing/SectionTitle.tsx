import { Appear } from "@/components/landing/Appear";

export function SectionTitle({ eyebrow, title, text, dark = false }: { eyebrow: React.ReactNode; title: string; text?: string; dark?: boolean }) {
  return (
    <Appear stagger={0.08} className="mx-auto max-w-3xl text-center">
      <p className={`inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] ${dark ? "text-violet-300" : "text-violet-600 dark:text-violet-300"}`}>{eyebrow}</p>
      <h2 className="mt-4 text-balance text-3xl font-bold leading-tight sm:text-5xl sm:leading-[1.1]">{title}</h2>
      {text && <p className={`mt-5 text-pretty text-lg ${dark ? "text-gray-400" : "text-gray-600 dark:text-gray-400"}`}>{text}</p>}
    </Appear>
  );
}
