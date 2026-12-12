"use client";

import {
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Mail,
  MessageSquare,
  Send,
  Settings2,
  Smartphone,
  Trash2,
  XCircle,
} from "lucide-react";
import { startTransition, useActionState, useMemo, useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import type { NotificationChannel, NotificationEvent, NotifyMode } from "@/generated/prisma/client";
import type { Dict } from "@/i18n/server";
import { dismissNotification, saveNotifySettings, sendAllQueued, sendNotification } from "./actions";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

/** Bu brauzeri push abunəçisi edir (FR-BLD-09) — serverin hazır olması ayrıdır, bu, konkret cihazı qoşur. */
function PushSubscribeButton({ enable, enabled, denied }: { enable: string; enabled: string; denied: string }) {
  const [state, setState] = useState<"idle" | "loading" | "on" | "denied" | "error">("idle");
  const envKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!envKey) return null;
  const key = envKey;

  async function subscribe() {
    setState("loading");
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState("denied");
        return;
      }
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) });
      const res = await fetch("/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(sub.toJSON()) });
      if (!res.ok) throw new Error("abunəlik saxlanmadı");
      setState("on");
    } catch {
      setState("error");
    }
  }

  return (
    <button
      type="button"
      onClick={subscribe}
      disabled={state === "loading" || state === "on"}
      className="ml-auto shrink-0 rounded-full border border-gray-200 px-2.5 py-0.5 text-xs font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-60"
    >
      {state === "on" ? enabled : state === "denied" ? denied : enable}
    </button>
  );
}

const CHANNELS: { value: NotificationChannel; icon: typeof Mail }[] = [
  { value: "EMAIL", icon: Mail },
  { value: "SMS", icon: MessageSquare },
  { value: "PUSH", icon: Smartphone },
  { value: "TELEGRAM", icon: Send },
];
const EVENTS: NotificationEvent[] = ["ORDER_NEW", "PAYMENT_CLAIMED", "PAYMENT_CONFIRMED", "REVIEW_NEW"];
const field = "h-9 w-full rounded-lg border border-gray-300 px-3 text-sm outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/20";

/**
 * Ayarlar formasının özü — bağlı/açıq vəziyyəti və düymə indi NotificationsPanel-in
 * başlıq sətrindədir (Ayarlar bildiriş lentinin öz kartına, sağ tərəfə köçürülüb).
 */
function NotifySettingsForm({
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
    <div className="border-t border-gray-100 px-4 pb-4 pt-3.5">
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
                    {!ready[value] ? (
                      <span className="ml-auto shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">{t.noProvider}</span>
                    ) : (
                      value === "PUSH" && <PushSubscribeButton enable={t.pushEnable} enabled={t.pushEnabled} denied={t.pushDenied} />
                    )}
                  </label>
                ))}
              </div>
              <p className="mt-1 text-xs text-gray-500">{t.channelsHint}</p>
            </div>

            {/* Hadisələr: çip seçimi — iş günü seçimi ilə eyni naxış */}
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
                <input name="notifyEmail" type="email" defaultValue={notifyEmail ?? ""} placeholder={accountEmail || t.accountEmail} className={field} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-gray-600">{t.notifyPhone}</span>
                <input name="notifyPhone" defaultValue={notifyPhone ?? ""} placeholder={profilePhone || t.profilePhone} className={field} />
              </label>
            </div>

            {anyUnready && <p className="rounded-lg bg-amber-50 px-3 py-1.5 text-xs text-amber-800">{t.emailWarning}</p>}
      </ActionForm>
    </div>
  );
}

export type FeedItem = {
  id: string;
  title: string;
  body: string | null;
  channel: string;
  event: string;
  target: string | null;
  status: "QUEUED" | "SENT" | "FAILED" | "SKIPPED";
  error: string | null;
  createdAt: string;
};

const dt = (iso: string) => {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${dd}.${mm}, ${hh}:${min}`;
};

const STATUS_ICON: Record<FeedItem["status"], typeof Clock> = {
  QUEUED: Clock,
  SENT: CheckCircle2,
  FAILED: XCircle,
  SKIPPED: XCircle,
};
const STATUS_COLOR: Record<FeedItem["status"], string> = {
  QUEUED: "text-amber-500",
  SENT: "text-emerald-500",
  FAILED: "text-red-500",
  SKIPPED: "text-gray-300",
};

type Filter = "all" | "QUEUED" | "SENT" | "FAILED";

/**
 * Köhnə dizayn "Ayarlar + Növbə + Son bildirişlər" üç ayrı qutudan ibarət idi.
 * İndi hamısı TƏK kartdadır: başlıq sətrində solda statusa görə süzülən seqment
 * (Son bildirişlər / Növbədə / Göndərildi / Alınmadı), sağda Ayarlar düyməsi —
 * kliklədikdə forma elə bu kartın içində, siyahının üstündə açılır.
 */
export function NotificationsPanel({
  items,
  labels: t,
  settings,
}: {
  items: FeedItem[];
  labels: Dict["panel"]["notifications"];
  settings: {
    mode: NotifyMode;
    channels: NotificationChannel[];
    events: NotificationEvent[];
    notifyEmail: string | null;
    notifyPhone: string | null;
    accountEmail: string;
    profilePhone: string;
    ready: Record<NotificationChannel, boolean>;
    channelLabels: Record<NotificationChannel, string>;
    eventLabels: Record<NotificationEvent, string>;
  };
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [allState, allAction, allPending] = useActionState(sendAllQueued, undefined);

  const queuedCount = useMemo(() => items.filter((n) => n.status === "QUEUED").length, [items]);
  const visible = useMemo(() => (filter === "all" ? items : items.filter((n) => n.status === filter)), [items, filter]);
  const anyUnready = Object.values(settings.ready).some((r) => !r);

  const tabs: { value: Filter; label: string; count?: number }[] = [
    { value: "all", label: t.recent },
    { value: "QUEUED", label: t.nsQUEUED, count: queuedCount },
    { value: "SENT", label: t.nsSENT },
    { value: "FAILED", label: t.nsFAILED },
  ];

  return (
    <section className="rounded-2xl border border-gray-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-3.5 pb-3">
        <div className="flex flex-wrap gap-1 rounded-full border border-gray-200 bg-gray-50 p-0.5">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilter(tab.value)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium transition ${
                filter === tab.value ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab.label}
              {typeof tab.count === "number" && tab.count > 0 && (
                <span className="rounded-full bg-[var(--brand)]/10 px-1.5 py-0 text-xs font-medium text-[var(--brand)]">{tab.count}</span>
              )}
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {queuedCount > 0 && (
            <button
              type="button"
              disabled={allPending}
              onClick={() => startTransition(() => allAction())}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand)] px-3.5 py-1.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
            >
              <Send size={14} aria-hidden /> {allPending ? t.sending : t.sendAll}
            </button>
          )}
          <button
            type="button"
            onClick={() => setSettingsOpen((v) => !v)}
            aria-expanded={settingsOpen}
            className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50"
          >
            <Settings2 size={14} className="shrink-0 text-gray-400" aria-hidden />
            {t.settings}
            {anyUnready && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden />}
            <ChevronDown size={14} className={`shrink-0 text-gray-400 transition ${settingsOpen ? "rotate-180" : ""}`} aria-hidden />
          </button>
        </div>
      </div>

      {settingsOpen && <NotifySettingsForm {...settings} labels={t} />}

      {allState?.error && (
        <p role="alert" className="px-4 pb-2 text-sm text-red-600">
          {allState.error}
        </p>
      )}

      {visible.length === 0 ? (
        <p className="border-t border-gray-100 px-4 py-8 text-center text-sm text-gray-500">
          {filter === "QUEUED" ? t.queueEmpty : t.recentEmpty}
        </p>
      ) : (
        <ul className="divide-y divide-gray-100 border-t border-gray-100">
          {visible.map((n) => {
            const Icon = STATUS_ICON[n.status];
            return (
              <li key={n.id} className="flex items-start gap-2.5 px-4 py-2.5">
                <Icon size={16} className={`mt-0.5 shrink-0 ${STATUS_COLOR[n.status]}`} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{n.title}</p>
                  {n.status === "QUEUED" && n.body && <p className="mt-0.5 truncate text-sm text-gray-500">{n.body}</p>}
                  <p className="mt-0.5 truncate text-xs text-gray-400">
                    {n.event} · {n.channel} · {n.target ?? t.noTarget}
                    {n.error ? ` · ${n.error}` : ""} · {dt(n.createdAt)}
                  </p>
                </div>
                {n.status === "QUEUED" ? (
                  <div className="flex shrink-0 items-center gap-1">
                    <ActionForm action={sendNotification} submitLabel="" className="contents" buttonClassName="hidden">
                      <input type="hidden" name="id" value={n.id} />
                      <button type="submit" aria-label={t.send} className="rounded-lg p-1.5 text-[var(--brand)] transition hover:bg-[var(--brand)]/10">
                        <Send size={15} aria-hidden />
                      </button>
                    </ActionForm>
                    <ActionForm action={dismissNotification} submitLabel="" className="contents" buttonClassName="hidden">
                      <input type="hidden" name="id" value={n.id} />
                      <button type="submit" aria-label={t.dismiss} className="rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-600">
                        <Trash2 size={15} aria-hidden />
                      </button>
                    </ActionForm>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
