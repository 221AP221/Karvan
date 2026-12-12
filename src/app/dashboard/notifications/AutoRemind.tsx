import { Card, buttonClass, secondaryButtonClass } from "@/components/ui";
import { getExtra } from "@/i18n/extra";
import { setAutoRemind, setWeeklySummary } from "./actions";

export async function AutoRemind({ enabled, emailReady, weekly }: { enabled: boolean; emailReady: boolean; weekly: boolean }) {
  const t = await getExtra();
  return (
    <Card title={t.remindTitle}>
      <p className="text-sm text-gray-600">
        {t.remindText}
      </p>
      {!emailReady && <p className="mt-2 text-sm text-amber-700">{t.remindNoEmail}</p>}
      <form action={setAutoRemind.bind(null, !enabled)} className="mt-3">
        <button className={enabled ? secondaryButtonClass : buttonClass}>{enabled ? t.turnOff : t.turnOn}</button>
      </form>
      <div className="mt-4 border-t border-gray-100 pt-3">
        <p className="text-sm font-medium">{t.weeklyTitle}</p>
        <p className="text-sm text-gray-600">{t.weeklyText}</p>
        <form action={setWeeklySummary.bind(null, !weekly)} className="mt-2">
          <button className={weekly ? secondaryButtonClass : buttonClass}>{weekly ? t.turnOff : t.turnOn}</button>
        </form>
      </div>
    </Card>
  );
}
