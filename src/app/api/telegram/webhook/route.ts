import { db } from "@/lib/db";
import { safeEqual } from "@/lib/safe-equal";
import { sendTelegram } from "@/lib/telegram";

export const dynamic = "force-dynamic";

/** Satıcı botda `/start <kod>` yazanda söhbət onun profilinə bağlanır. */
export async function POST(request: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || !safeEqual(request.headers.get("x-telegram-bot-api-secret-token") ?? "", secret)) return new Response("Not found", { status: 404 });

  const update = (await request.json().catch(() => null)) as { message?: { text?: string; chat?: { id: number; type: string } } } | null;
  const chat = update?.message?.chat;
  const code = update?.message?.text?.match(/^\/start ([A-Za-z0-9_-]{16,64})$/)?.[1];
  if (chat?.type === "private" && code) {
    const { count } = await db.profile.updateMany({ where: { telegramLinkCode: code }, data: { telegramChatId: String(chat.id), telegramLinkCode: null } });
    if (count) await sendTelegram(String(chat.id), "Karvan bildirişləri qoşuldu. Panelin Bildirişlər bölməsində Telegram kanalını seçin.");
  }
  return Response.json({ ok: true });
}
