import { Card, buttonClass, secondaryButtonClass } from "@/components/ui";
import { getExtra } from "@/i18n/extra";
import { setAutoRemind } from "./actions";

export async function AutoRemind({ enabled, emailReady }: { enabled: boolean; emailReady: boolean }) {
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
    </Card>
  );
}
