"use client";

import { useTr, T } from "@/i18n/admin/client";
import { ArrowDown, ArrowUp, Ban, CheckCircle2, LoaderCircle, LogOut, Pencil, ShieldCheck, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { type BulkResult, bulkBlock, bulkEndSessions, bulkSetPlan, bulkUnblock, stepPlan } from "../actions";
import { PlanBadge, StatusBadge } from "../ui";

export type UserRow = {
  id: string;
  name: string;
  email: string;
  username: string | null;
  plan: "FREE" | "PRO" | "PRO_MAX";
  services: number;
  orders: number;
  invoices: number;
  blocked: boolean;
  admin: boolean;
  created: string;
};

const REASONS = ["Saxta elanlar", "Müştəri şikayətləri", "Spam", "Ödəniş fırıldaqçılığı", "Qaydalara zidd məzmun"];

const iconBtn =
  "grid h-8 w-8 place-items-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:pointer-events-none disabled:opacity-30";

export function UsersTable({ rows }: { rows: UserRow[] }) {
  const tr = useTr();
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const [busyRow, setBusyRow] = useState<string | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [blockIds, setBlockIds] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [plan, setPlan] = useState<string>("PRO");
  const dialog = useRef<HTMLDialogElement>(null);

  const all = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const ids = [...selected];

  function run(label: string, fn: () => Promise<BulkResult>, row?: string) {
    setBusyRow(row ?? null);
    start(async () => {
      const res = await fn();
      setBusyRow(null);
      if (res.error) setToast({ ok: false, text: res.error });
      else {
        const extra = res.skipped ? tr(" ({0} ötürüldü)", res.skipped) : "";
        setToast({ ok: true, text: `${label}${res.done !== undefined && !row ? `: ${res.done} hesab` : ""}${extra}` });
        if (!row) setSelected(new Set());
      }
      router.refresh();
      setTimeout(() => setToast(null), 4000);
    });
  }

  function openBlock(target: string[]) {
    setBlockIds(target);
    setReason("");
    dialog.current?.showModal();
  }

  function toggle(id: string) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <>
      {/* Toplu əməliyyatlar: seçim olanda görünür */}
      {selected.size > 0 && (
        <div className="sticky top-2 z-20 mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-gray-900 p-2 pl-4 text-sm text-white">
          <span className="font-medium">{selected.size}{" "}<T>seçildi</T></span>
          <span className="mx-1 h-5 w-px bg-white/20" />
          <select value={plan} onChange={(e) => setPlan(e.target.value)} className="h-9 rounded-lg bg-white/10 px-2 text-white outline-none" aria-label={tr("Tarif")}>
            <option value="FREE" className="text-gray-900"><T>Pulsuz</T></option>
            <option value="PRO" className="text-gray-900"><T>Pro</T></option>
            <option value="PRO_MAX" className="text-gray-900"><T>Pro Max</T></option>
          </select>
          <button disabled={pending} onClick={() => run(tr("Tarif dəyişdi"), () => bulkSetPlan(ids, plan))} className="h-9 rounded-lg bg-white px-3 font-medium text-gray-900 hover:bg-gray-100"><T>Tarifi tətbiq et</T></button>
          <button disabled={pending} onClick={() => openBlock(ids)} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-3 font-medium hover:bg-red-500">
            <Ban size={15} aria-hidden />{" "}<T>Blokla</T></button>
          <button disabled={pending} onClick={() => run(tr("Blok götürüldü"), () => bulkUnblock(ids))} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/10 px-3 hover:bg-white/20">
            <ShieldCheck size={15} aria-hidden />{" "}<T>Bloku götür</T></button>
          <button disabled={pending} onClick={() => run(tr("Sessiyalar bağlandı"), () => bulkEndSessions(ids))} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/10 px-3 hover:bg-white/20">
            <LogOut size={15} aria-hidden />{" "}<T>Çıxış etdir</T></button>
          {pending && <LoaderCircle size={16} className="animate-spin" aria-hidden />}
          <button onClick={() => setSelected(new Set())} className="ml-auto grid h-9 w-9 place-items-center rounded-lg hover:bg-white/10" aria-label={tr("Seçimi təmizlə")}>
            <X size={16} aria-hidden />
          </button>
        </div>
      )}

      {toast && (
        <div role="status" className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium ${toast.ok ? "bg-emerald-600 text-white" : "bg-red-600 text-white"}`}>
          {toast.ok ? <CheckCircle2 size={16} aria-hidden /> : <Ban size={16} aria-hidden />} {toast.text}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500">
            <tr>
              <th className="w-10 px-4 py-2.5">
                <input
                  type="checkbox"
                  checked={all}
                  onChange={() => setSelected(all ? new Set() : new Set(rows.map((r) => r.id)))}
                  aria-label={tr("Hamısını seç")}
                  className="h-4 w-4 accent-gray-900"
                />
              </th>
              <th className="px-2 py-2.5 text-left font-medium"><T>İstifadəçi</T></th>
              <th className="px-3 py-2.5 text-left font-medium"><T>Tarif</T></th>
              <th className="px-3 py-2.5 text-right font-medium"><T>Xidmət</T></th>
              <th className="px-3 py-2.5 text-right font-medium"><T>Sifariş</T></th>
              <th className="px-3 py-2.5 text-right font-medium"><T>Faktura</T></th>
              <th className="px-3 py-2.5 text-left font-medium"><T>Status</T></th>
              <th className="px-3 py-2.5 text-right font-medium"><T>Qeydiyyat</T></th>
              <th className="px-4 py-2.5 text-right font-medium"><T>Əməliyyatlar</T></th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {rows.map((u) => {
              const busy = pending && busyRow === u.id;
              return (
                <tr key={u.id} className={`border-t border-gray-100 ${selected.has(u.id) ? "bg-gray-50" : "hover:bg-gray-50"}`}>
                  <td className="px-4 py-3">
                    <input type="checkbox" checked={selected.has(u.id)} onChange={() => toggle(u.id)} aria-label={tr("{0} seç", u.name)} className="h-4 w-4 accent-gray-900" />
                  </td>
                  <td className="px-2 py-3">
                    <Link href={`/admin/users/${u.id}`} className="font-medium text-gray-900 hover:underline">
                      {u.name}
                    </Link>
                    <span className="block text-xs text-gray-500">
                      {u.email}
                      {u.username && (
                        <>
                          {" · "}
                          <a href={`/${u.username}`} target="_blank" className="hover:underline">
                            @{u.username}
                          </a>
                        </>
                      )}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <PlanBadge plan={u.plan} />
                  </td>
                  <td className="px-3 py-3 text-right">{u.services}</td>
                  <td className="px-3 py-3 text-right">{u.orders}</td>
                  <td className="px-3 py-3 text-right">{u.invoices}</td>
                  <td className="px-3 py-3">
                    <StatusBadge blocked={u.blocked} admin={u.admin} />
                  </td>
                  <td className="px-3 py-3 text-right text-xs text-gray-500">{u.created}</td>
                  <td className="px-4 py-2">
                    <div className="flex items-center justify-end gap-0.5">
                      {busy && <LoaderCircle size={15} className="mr-1 animate-spin text-gray-400" aria-hidden />}
                      <button disabled={pending || u.plan === "PRO_MAX"} onClick={() => run(tr("Tarif qaldırıldı"), () => stepPlan(u.id, 1), u.id)} className={iconBtn} title={tr("Tarifi qaldır")} aria-label={tr("{0}: tarifi qaldır", u.name)}>
                        <ArrowUp size={16} aria-hidden />
                      </button>
                      <button disabled={pending || u.plan === "FREE"} onClick={() => run(tr("Tarif salındı"), () => stepPlan(u.id, -1), u.id)} className={iconBtn} title={tr("Tarifi sal")} aria-label={tr("{0}: tarifi sal", u.name)}>
                        <ArrowDown size={16} aria-hidden />
                      </button>
                      {!u.admin &&
                        (u.blocked ? (
                          <button disabled={pending} onClick={() => run(tr("Blok götürüldü"), () => bulkUnblock([u.id]), u.id)} className={`${iconBtn} text-emerald-600`} title={tr("Bloku götür")} aria-label={tr("{0}: bloku götür", u.name)}>
                            <ShieldCheck size={16} aria-hidden />
                          </button>
                        ) : (
                          <button disabled={pending} onClick={() => openBlock([u.id])} className={`${iconBtn} hover:bg-red-50 hover:text-red-600`} title={tr("Blokla")} aria-label={tr("{0}: blokla", u.name)}>
                            <Ban size={16} aria-hidden />
                          </button>
                        ))}
                      <Link href={`/admin/users/${u.id}#duzelis`} className={iconBtn} title={tr("Məlumatları dəyiş")} aria-label={tr("{0}: dəyiş", u.name)}>
                        <Pencil size={15} aria-hidden />
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && <p className="p-8 text-center text-sm text-gray-500"><T>Heç nə tapılmadı.</T></p>}
      </div>

      {/* Bloklama səbəbi */}
      <dialog ref={dialog} className="m-auto w-full max-w-md rounded-lg p-0 backdrop:bg-black/40">
        <form
          method="dialog"
          onSubmit={(e) => {
            if (reason.trim().length < 3) {
              e.preventDefault();
              return;
            }
            run(tr("Bloklandı"), () => bulkBlock(blockIds, reason), blockIds.length === 1 ? blockIds[0] : undefined);
          }}
          className="p-6"
        >
          <h2 className="text-lg font-semibold">{blockIds.length === 1 ? tr("Hesabı blokla") : tr("{0} hesabı blokla", blockIds.length)}</h2>
          <p className="mt-1 text-sm text-gray-500"><T>Hesab dərhal çıxış edir, səhifəsi və xidmətləri gizlənir. Sonradan bərpa etmək olar.</T></p>
          <div className="mt-4 flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <button key={r} type="button" onClick={() => setReason(r)} className={`rounded-md border px-3 py-1 text-xs ${reason === r ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 text-gray-700 hover:border-gray-500"}`}>
                {tr(r)}
              </button>
            ))}
          </div>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            maxLength={300}
            placeholder={tr("Səbəb")}
            aria-label={tr("Bloklama səbəbi")}
            className="mt-3 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900"
          />
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50"><T>Ləğv et</T></button>
            <button disabled={reason.trim().length < 3} className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"><T>Blokla</T></button>
          </div>
        </form>
      </dialog>
    </>
  );
}
