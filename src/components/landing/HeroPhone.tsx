"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BatteryFull, SignalHigh, Wifi } from "lucide-react";
import { useEffect, useRef, useState } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export type PhoneText = {
  services: string;
  order: string;
  cards: { order: string; orderValue: string; invoice: string; paid: string };
  profiles: { name: string; role: string; items: { title: string; price: string }[] }[];
};

const ROTATE_MS = 10000;
const FADE_MS = 400;

function initials(name: string) {
  const parts = name.split(" ").filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

// Hero telefonu: giriş animasiyası, siçana görə 3D əyilmə, scroll zamanı parallaks,
// ekran daxilindəki profil hər 10 saniyədə başqa bir sahə nümayəndəsinə keçir.
export function HeroPhone({ t }: { t: PhoneText }) {
  const root = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (t.profiles.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const id = setInterval(() => {
      setVisible(false);
      window.setTimeout(() => {
        setIndex((i) => (i + 1) % t.profiles.length);
        setVisible(true);
      }, FADE_MS);
    }, ROTATE_MS);

    return () => clearInterval(id);
  }, [t.profiles.length]);

  useGSAP(
    () => {
      const phone = root.current!.querySelector<HTMLElement>("[data-phone]")!;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(phone, { autoAlpha: 1 });
      });

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          phone,
          { autoAlpha: 0, y: 120, rotateX: 25, rotateZ: -6, scale: 0.9 },
          { autoAlpha: 1, y: 0, rotateX: 0, rotateZ: 0, scale: 1, duration: 1.1, ease: "expo.out" },
        );

        // Scroll parallaksı
        const scroll = { trigger: root.current, start: "top 30%", end: "bottom top", scrub: 1 };
        gsap.to(phone, { yPercent: 18, rotateZ: 4, ease: "none", scrollTrigger: scroll });
      });

      // Masaüstündə siçana görə 3D əyilmə
      mm.add("(prefers-reduced-motion: no-preference) and (pointer: fine)", () => {
        const rotX = gsap.quickTo(phone, "rotateX", { duration: 0.8, ease: "power3.out" });
        const rotY = gsap.quickTo(phone, "rotateY", { duration: 0.8, ease: "power3.out" });
        const onMove = (e: PointerEvent) => {
          rotY((e.clientX / window.innerWidth - 0.5) * 16);
          rotX(-(e.clientY / window.innerHeight - 0.5) * 12);
        };
        window.addEventListener("pointermove", onMove);
        return () => window.removeEventListener("pointermove", onMove);
      });
    },
    { scope: root },
  );

  const profile = t.profiles[index];

  return (
    <div ref={root} className="relative mx-auto w-full max-w-[170px] [perspective:1200px]">
      <div
        aria-hidden
        className="absolute -inset-10 -z-10 rounded-full bg-gradient-to-tr from-violet-400/40 via-pink-300/40 to-amber-200/40 blur-3xl"
      />

      <div data-phone className="invisible relative [transform-style:preserve-3d]">
        {/* Real iPhone 17 çərçivə fotosu (şəffaf ekran, kommersiya istifadəsi üçün sərbəst, atribusiya tələb olunmur) */}
        <img src="/mockups/iphone17-frame.webp" alt="" aria-hidden className="pointer-events-none relative z-10 w-full select-none" draggable={false} />

        <div
          className="absolute overflow-hidden rounded-[1.6rem] px-3 pb-3 text-gray-900 dark:text-pink-50"
          style={{ left: "4.1%", right: "4.1%", top: "7.2%", bottom: "1.6%" }}
        >
          {/* Status bar: ekranın real tətbiq olduğunu dərhal göstərir */}
          <div className="flex items-center justify-between pb-0.5 pt-1 text-[7px] font-semibold text-gray-900 dark:text-pink-50">
            <span>9:41</span>
            <span className="flex items-center gap-0.5 text-gray-900 dark:text-pink-50">
              <SignalHigh size={7} strokeWidth={2.2} aria-hidden />
              <Wifi size={7} strokeWidth={2.2} aria-hidden />
              <BatteryFull size={8} strokeWidth={2.2} aria-hidden />
            </span>
          </div>

          <div className={`transition-all duration-500 ease-out ${visible ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"}`}>
            <div className="pt-0.5 text-center">
              <div className="mx-auto h-7 w-7 rounded-full bg-gradient-to-br from-pink-500 to-violet-600 p-0.5">
                <div className="grid h-full w-full place-items-center rounded-full bg-white text-[9px] font-bold text-pink-600">{initials(profile.name)}</div>
              </div>
              <p className="mt-0.5 text-[9px] font-semibold">{profile.name}</p>
              <p className="text-[7px] text-gray-500 dark:text-pink-200/80">{profile.role}</p>
            </div>
            <div className="mt-1 grid grid-cols-2 gap-1.5 text-[7px] font-medium text-gray-900">
              <span className="rounded-md border border-gray-200 bg-white py-0.5 text-center">Instagram</span>
              <span className="rounded-md border border-gray-200 bg-white py-0.5 text-center">WhatsApp</span>
            </div>
            <p className="mb-1 mt-2 text-[7px] font-semibold uppercase text-gray-500">{t.services}</p>
            <div className="flex flex-col gap-1.5">
              {profile.items.map((s) => (
                <div key={s.title} className="rounded-md border border-gray-200 bg-white p-1.5 text-gray-900">
                  <div className="mb-1 flex items-center justify-between text-[8px]">
                    <span className="font-medium">{s.title}</span>
                    <span className="font-semibold text-gray-700">{s.price}</span>
                  </div>
                  <span className="block rounded-full bg-pink-600 py-1 text-center text-[7px] font-medium text-white">
                    {t.order}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
