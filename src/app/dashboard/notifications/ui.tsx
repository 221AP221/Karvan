"use client";

import { Check, Inbox, Mail, MessageSquare, Send, Smartphone, Trash2 } from "lucide-react";
import { startTransition, useActionState, useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import type { NotificationChannel, NotificationEvent, NotifyMode } from "@/generated/prisma/client";
import type { Dict } from "@/i18n/server";
import { dismissNotification, saveNotifySettings, sendAllQueued, sendNotification } from "./actions";

const CHANNELS: { value: NotificationChannel; icon: typeof Mail }[] = [
  { value: "EMAIL", icon: Mail },
  { value: "SMS", icon: MessageSquare },
  { value: "PUSH", icon: Smartphone },
];
const EVENTS: NotificationEvent[] = ["ORDER_NEW", "PAYMENT_CLAIMED", "PAYMENT_CONFIRMED", "REVIEW_NEW"];
const field = "h-10 w-full rounded-lg border border-gray-300 px-3 text-sm outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/20";

export function NotifySettings({
  mode: initialMode,
  channels,
  events,
  notifyEmail,
  notifyPhone,
  accountEmail,
  profilePhone,
  ready,
  labels: t,
  channelLabels,
  eventLabels,
}: {
  mode: NotifyMode;
  channels: NotificationChannel[];
  events: NotificationEvent[];
  notifyEmail: string | null;
  notifyPhone: string | null;
  accountEmail: string;
  profilePhone: string;
  ready: Record<NotificationChannel, boolean>;
  labels: Dict["panel"]["notifications"];
  channelLabels: Record<NotificationChannel, string>;
  eventLabels: Record<NotificationEvent, string>;
}) {
  const [mode, setMode] = useState<NotifyMode>(initialMode);
  const anyUnready = Object.values(ready).some((r) => !r);

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-4">
      <h2 className="mb-3 text-sm font-semibold">{t.settings}</h2>
      <ActionForm action={saveNotifySettings} submitLabel={t.save} successMessage={t.saved} className="flex flex-col gap-4">
        {/* Göndərmə rejimi: ikili seçim olduğu üçün böyük kartlar yox, tək seqment */}
        <div>
          <span className="mb-1.5 block text-sm font-medium text-gray-700">{t.mode}</span>
          <div className="inline-flex rounded-full border border-gray-200 bg-gray-50 p-0.5">
            {(
              [
                ["AUTO", t.auto],
                ["MANUAL", t.manual],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="relative">
                <input type="radio" name="mode" value={value} checked={mode === value} onChange={() => setMode(value)} className="sr-only" />
                <span
                  className={`block cursor-pointer rounded-full px-3.5 py-1 text-sm font-medium transition ${
                    mode === value ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  {label}
                </span>
              </label>
            ))}
          </div>
          <p className="mt-1 text-xs text-gray-500">{mode === "AUTO" ? t.autoText : t.manualText}</p>
        </div>

        {/* Kanallar: sətir-sətir, hazır olmayan kanal açıq-aşkar işarələnir */}
        <div>
          <span className="mb-1.5 block text-sm font-medium text-gray-700">{t.channels}</span>
          <div className="overflow-hidden rounded-xl border border-gray-200">
            {CHANNELS.map(({ value, icon: Icon }, i) => (
              <label
                key={value}
                className={`flex cursor-pointer items-center gap-2.5 px-3 py-1.5 ${i > 0 ? "border-t border-gray-100" : ""} hover:bg-gray-50`}
              >
                <input type="checkbox" name="channels" value={value} defaultChecked={channels.includes(value)} className="peer sr-only" />
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded border border-gray-300 bg-white text-white transition peer-checked:border-[var(--brand)] peer-checked:bg-[var(--brand)]">
                  <Check size={13} strokeWidth={3} aria-hidden />
                </span>
                <Icon size={16} className="shrink-0 text-gray-400" aria-hidden />
                <span className="text-sm font-medium text-gray-800">{channelLabels[value]}</span>
                {!ready[value] && (
                  <span className="ml-auto shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">{t.noProvider}</span>
                )}
              </label>
            ))}
          </div>
          <p className="mt-1 text-xs text-gray-500">{t.channelsHint}</p>
        </div>

        {/* Hadisələr: iş günləri çipləri ilə eyni naxış — bir baxışda seçili olan görünür */}
        <div>
          <span className="mb-1.5 block text-sm font-medium text-gray-700">{t.events}</span>
          <div className="flex flex-wrap gap-1.5">
            {EVENTS.map((event) => (
              <label key={event} className="cursor-pointer">
                <input type="checkbox" name="events" value={event} defaultChecked={events.includes(event)} className="peer sr-only" />
                <span className="block rounded-full border border-gray-300 px-3 py-1 text-sm font-medium text-gray-600 transition peer-checked:border-[var(--brand)] peer-checked:bg-[var(--brand)]/10 peer-checked:text-[var(--brand)]">
                  {eventLabels[event]}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="grid gap-3 border-t border-gray-100 pt-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-gray-600">{t.notifyEmail}</span>
            <input name="notifyEmail" type="email" defaultValue={notifyEmail ?? ""} placeholder={accountEmail || t.accountEmail} className={field.replace("h-10", "h-9")} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-gray-600">{t.notifyPhone}</span>
            <input name="notifyPhone" defaultValue={notifyPhone ?? ""} placeholder={profilePhone || t.profilePhone} className={field.replace("h-10", "h-9")} />
          </label>
        </div>

        {anyUnready && <p className="rounded-lg bg-amber-50 px-3 py-1.5 text-xs text-amber-800">{t.emailWarning}</p>}
      </ActionForm>
    </section>
  );
}

type QueueItem = { id: string; title: string; body: string; channel: string; event: string; target: string | null; createdAt: string };

const dt = (iso: string) => {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${dd}.${mm}, ${hh}:${min}`;
};

export function NotifyQueue({ items, labels: t }: { items: QueueItem[]; labels: Dict["panel"]["notifications"]; locale: string }) {
  const [allState, allAction, allPending] = useActionState(sendAllQueued, undefined);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
        <Inbox size={22} className="text-gray-300" aria-hidden />
        <p className="text-sm text-gray-500">{t.queueEmpty}</p>
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <p className="text-sm text-gray-500">{t.queueCount.replace("{n}", String(items.length))}</p>
        <button
          type="button"
          disabled={allPending}
          onClick={() => startTransition(() => allAction())}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand)] px-3.5 py-1.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
        >
          <Send size={15} aria-hidden /> {allPending ? t.sending : t.sendAll}
        </button>
      </div>
      {allState?.error && (
        <p role="alert" className="px-4 pb-2 text-sm text-red-600">
          {allState.error}
        </p>
      )}

      <ul className="divide-y divide-gray-100 border-t border-gray-100">
        {items.map((n) => (
          <li key={n.id} className="flex items-start gap-2.5 px-4 py-2">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{n.title}</p>
              <p className="mt-0.5 truncate text-sm text-gray-500">{n.body}</p>
              <p className="mt-1 text-xs text-gray-400">
                {n.event} · {n.channel} · {n.target ?? t.noTarget} · {dt(n.createdAt)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <ActionForm action={sendNotification} submitLabel="" className="contents" buttonClassName="hidden">
                <input type="hidden" name="id" value={n.id} />
                <button type="submit" aria-label={t.send} className="rounded-lg p-2 text-[var(--brand)] transition hover:bg-[var(--brand)]/10">
                  <Send size={15} aria-hidden />
                </button>
              </ActionForm>
              <ActionForm action={dismissNotification} submitLabel="" className="contents" buttonClassName="hidden">
                <input type="hidden" name="id" value={n.id} />
                <button type="submit" aria-label={t.dismiss} className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600">
                  <Trash2 size={15} aria-hidden />
                </button>
              </ActionForm>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

const STATUS_DOT: Record<string, string> = {
  SENT: "bg-emerald-500",
  FAILED: "bg-red-500",
  SKIPPED: "bg-gray-300",
};

export function RecentList({
  items,
  labels: t,
}: {
  items: { id: string; title: string; event: string; channel: string; target: string | null; status: string; error: string | null; createdAt: string }[];
  labels: Dict["panel"]["notifications"];
}) {
  if (items.length === 0) {
    return <p className="px-4 py-6 text-center text-sm text-gray-500">{t.recentEmpty}</p>;
  }

  return (
    <ul className="divide-y divide-gray-100">
      {items.map((n) => (
        <li key={n.id} className="flex items-start gap-2.5 px-4 py-2">
          <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT[n.status] ?? "bg-gray-300"}`} aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{n.title}</p>
            <p className="mt-0.5 truncate text-xs text-gray-500">
              {n.event} · {n.channel} · {n.target ?? "—"}
              {n.error ? ` · ${n.error}` : ""}
            </p>
          </div>
          <span className="shrink-0 text-xs text-gray-400">{dt(n.createdAt)}</span>
        </li>
      ))}
    </ul>
  );
}
