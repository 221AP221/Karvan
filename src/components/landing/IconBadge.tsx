import type { LucideIcon } from "lucide-react";

const SIZES = {
  sm: { box: "h-9 w-9 rounded-xl", icon: 18 },
  md: { box: "h-12 w-12 rounded-2xl", icon: 22 },
  lg: { box: "h-14 w-14 rounded-2xl", icon: 26 },
};

// Premium ikon nişanı: incə qradiyent çərçivə, daxili parıltı, vahid xətt qalınlığı.
export function IconBadge({
  icon: Icon,
  size = "md",
  tone = "brand",
}: {
  icon: LucideIcon;
  size?: keyof typeof SIZES;
  tone?: "brand" | "solid" | "success" | "dark" | "info";
}) {
  const s = SIZES[size];
  const tones = {
    brand: "text-violet-600 ring-1 ring-gray-200 dark:text-violet-300 dark:ring-white/10",
    solid: "bg-violet-600 text-white",
    success: "text-emerald-600 ring-1 ring-gray-200 dark:ring-white/10",
    info: "text-sky-600 ring-1 ring-gray-200 dark:ring-white/10",
    dark: "text-violet-200 ring-1 ring-white/15",
  };
  return (
    <span className={`grid shrink-0 place-items-center ${s.box} ${tones[tone]}`}>
      <Icon size={s.icon} strokeWidth={1.75} aria-hidden />
    </span>
  );
}
