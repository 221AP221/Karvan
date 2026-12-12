"use client";

import { useTr, T } from "@/i18n/admin/client";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { type BulkResult, bulkEndSessions, bulkUnblock, stepPlan } from "../../actions";

const NAMES = { FREE: "Pulsuz", PRO: "Pro", PRO_MAX: "Pro Max" } as const;
const ORDER = ["FREE", "PRO", "PRO_MAX"] as const;

// İstifadəçi səhifəsinin yuxarısındakı əməliyyat düymələri
export function QuickActions({ userId, plan, blocked, protectedUser, sessions }: { userId: string; plan: keyof typeof NAMES; blocked: boolean; protectedUser: boolean; sessions: number }) {
  const tr = useTr();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [active, setActive] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const i = ORDER.indexOf(plan);
  const up = ORDER[i + 1];
  const down = ORDER[i - 1];

  function run(key: string, label: string, fn: () => Promise<BulkResult>) {
    setActive(key);
    start(async () => {
      const res = await fn();
      setMsg(res.error ? { ok: false, text: res.error } : { ok: true, text: label });
      setActive(null);
      router.refresh();
    });
  }

  const button = "inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-800 hover:border-gray-900 disabled:pointer-events-none disabled:opacity-40";
  const spin = (key: string) => pending && active === key && <LoaderCircle size={14} className="animate-spin" aria-hidden />;

  return (
    <section aria-label={tr("Əməliyyatlar")} className="mb-8">
      <div className="flex flex-wrap gap-2">
        <button disabled={!up || pending} onClick={() => run("up", tr("Tarif qaldırıldı: {0}", NAMES[up!]), () => stepPlan(userId, 1))} className={button}>
          {up ? tr("Tarifi qaldır: {0}", NAMES[up]) : tr("Ən yüksək tarifdədir")} {spin("up")}
        </button>
        <button disabled={!down || pending} onClick={() => run("down", tr("Tarif salındı: {0}", NAMES[down!]), () => stepPlan(userId, -1))} className={button}>
          {down ? `Tarifi sal: ${NAMES[down]}` : tr("Pulsuz tarifdədir")} {spin("down")}
        </button>
        {blocked ? (
          <button disabled={pending} onClick={() => run("unblock", tr("Blok götürüldü"), () => bulkUnblock([userId]))} className={button}><T>Bloku götür</T>{" "}{spin("unblock")}
          </button>
        ) : (
          !protectedUser && (
            <a href="#bloklama" className={`${button} text-red-700`}><T>Blokla</T></a>
          )
        )}
        <button disabled={protectedUser || !sessions || pending} onClick={() => run("logout", tr("Bütün cihazlardan çıxarıldı"), () => bulkEndSessions([userId]))} className={button}><T>Çıxış etdir (</T>{sessions}) {spin("logout")}
        </button>
        <a href="#duzelis" className={button}><T>Məlumatları dəyiş</T></a>
        <a href="#fealiyyet" className={button}><T>Fəaliyyət</T></a>
      </div>
      {msg && (
        <p role="status" className={`mt-3 text-sm ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>
          {msg.text}
        </p>
      )}
    </section>
  );
}
