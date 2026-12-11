// Render Cron Job: /api/health-i yoxlayır, çökübsə Resend ilə xəbərdarlıq e-poçtu göndərir.
// Mühit dəyişənləri: HEALTH_URL, ALERT_EMAIL, RESEND_API_KEY, EMAIL_FROM.

const healthUrl = process.env.HEALTH_URL;
const alertEmail = process.env.ALERT_EMAIL;
const resendKey = process.env.RESEND_API_KEY;
const emailFrom = process.env.EMAIL_FROM;

if (!healthUrl || !alertEmail || !resendKey || !emailFrom) {
  console.error("HEALTH_URL, ALERT_EMAIL, RESEND_API_KEY, EMAIL_FROM mühit dəyişənləri lazımdır");
  process.exit(1);
}

async function sendAlert(reason) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: emailFrom,
      to: alertEmail,
      subject: "Karvan: sayt cavab vermir",
      text: `${healthUrl} yoxlanışı uğursuz oldu.\n\nSəbəb: ${reason}\nVaxt: ${new Date().toISOString()}`,
    }),
  });
  if (!res.ok) {
    console.error("Xəbərdarlıq e-poçtu göndərilmədi:", res.status, await res.text().catch(() => ""));
  }
}

try {
  const res = await fetch(healthUrl, { signal: AbortSignal.timeout(15_000) });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.ok) {
    await sendAlert(`HTTP ${res.status}, body: ${JSON.stringify(body)}`);
    process.exit(1);
  }
  console.log("OK:", JSON.stringify(body));
} catch (err) {
  await sendAlert(String(err));
  process.exit(1);
}
