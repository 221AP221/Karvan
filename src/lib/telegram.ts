/** Telegram Bot API (FR-BLD-08). Token yoxdursa kanal sadəcə "qoşulmayıb" sayılır. */
export function telegramReady() {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_BOT_USERNAME && process.env.TELEGRAM_WEBHOOK_SECRET);
}

export const telegramLink = (code: string) => `https://t.me/${process.env.TELEGRAM_BOT_USERNAME}?start=${code}`;

export async function sendTelegram(chatId: string, text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text }),
      signal: AbortSignal.timeout(15_000),
    });
    return res.ok;
  } catch {
    // Xəta mətni URL-dəki tokeni daşıya bilər, ona görə loqa yazılmır
    console.error("Telegram göndərilmədi");
    return false;
  }
}
