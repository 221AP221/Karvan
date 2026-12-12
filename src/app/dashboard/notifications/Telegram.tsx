import { Card, buttonClass, secondaryButtonClass } from "@/components/ui";
import { getExtra } from "@/i18n/extra";
import { connectTelegram, disconnectTelegram } from "./actions";

export async function Telegram({ connected }: { connected: boolean }) {
  const t = await getExtra();
  return (
    <Card title="Telegram">
      <p className="text-sm text-gray-600">{connected ? t.tgConnected : t.tgHint}</p>
      <form action={connected ? disconnectTelegram : connectTelegram} className="mt-3">
        <button className={connected ? secondaryButtonClass : buttonClass}>{connected ? t.tgDisconnect : t.tgConnect}</button>
      </form>
    </Card>
  );
}
