import { T } from "@/i18n/admin/client";
import { getTr } from "@/i18n/admin/server";
import { Bot } from "lucide-react";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin";
import { STALE_CLIENT, getAiConfig, getStoredAi, settingsReady, storedAiUnreadable } from "@/lib/ai-settings";
import { PageTitle, card } from "../ui";
import { AiSettingsForm } from "./AiSettingsForm";

export const metadata: Metadata = { title: "Parametrlər" };

export default async function AdminSettings() {
  const tr = await getTr();
  const admin = await requireAdmin();
  const [stored, active, unreadable] = await Promise.all([getStoredAi(), getAiConfig(), storedAiUnreadable()]);
  return (
    <div>
      <PageTitle title={tr("Parametrlər")} text={tr("Sistem ayarları: bir dəfə yazılır, sayt hər dəfə özü işləyir")} />
      <section className={`${card} max-w-2xl p-6`}>
        <div className="flex items-center gap-3">
          <span className="grid h-6 w-6 place-items-center">
            <Bot size={20} aria-hidden />
          </span>
          <div>
            <h2 className="font-semibold"><T>AI köməkçi</T></h2>
            <p className="text-sm text-gray-500">
              {active ? (
                <><T>Aktiv:</T>{" "}<strong className="text-gray-900">{active.kind === "anthropic" ? "Claude" : active.name}</strong>{active.kind === "openai" && <> · {active.model}</>}{stored ? "" : tr(" (.env faylından)")}</>
              ) : (
                tr("Qoşulmayıb: faktura, təsvir, rəng və xatırlatma düymələri işləmir")
              )}
            </p>
          </div>
        </div>
        {unreadable && (
          <p role="alert" className="mt-5 rounded-lg bg-amber-50 p-3 text-sm text-amber-900"><T>Saxlanılmış AI açarı oxunmur: APP_SECRET dəyişib və ya .env faylı yenisi ilə əvəzlənib. Açarı aşağıda bir daha yazın.</T></p>
        )}
        {!settingsReady() ? (
          <p role="alert" className="mt-5 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{STALE_CLIENT}</p>
        ) : admin.role === "SUPER_ADMIN" ? (
          <AiSettingsForm provider={stored?.provider ?? ""} model={stored?.model ?? ""} hasKey={Boolean(stored?.apiKey)} />
        ) : (
          <p className="mt-5 rounded-lg bg-amber-50 p-3 text-sm text-amber-900"><T>AI ayarını yalnız super admin dəyişə bilər.</T></p>
        )}
      </section>
    </div>
  );
}
