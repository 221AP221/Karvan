// Render Cron Job: /api/health-i yoxlayır, çökübsə Resend ilə xəbərdarlıq e-poçtu göndərir
// və (mümkün olarsa) admin jurnalına qeyd yazır. Email əsas kanaldır — DB/sayt çökəndə də işləyir.
// Mühit dəyişənləri: HEALTH_URL, ALERT_EMAIL, RESEND_API_KEY, EMAIL_FROM. İxtiyari: APP_URL, CRON_SECRET.

const healthUrl = process.env.HEALTH_URL;
const alertEmail = process.env.ALERT_EMAIL;
const resendKey = process.env.RESEND_API_KEY;
const emailFrom = process.env.EMAIL_FROM;
const appUrl = process.env.APP_URL;
const cronSecret = process.env.CRON_SECRET;

if (!healthUrl || !alertEmail || !resendKey || !emailFrom) {
  console.error("HEALTH_URL, ALERT_EMAIL, RESEND_API_KEY, EMAIL_FROM mühit dəyişənləri lazımdır");
  process.exit(1);
}

async function reportToAdminLog(reason) {
  if (!appUrl || !cronSecret) return;
  try {
    await fetch(`${appUrl}/api/cron/monitor-report`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cronSecret}`, "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    // DB/sayt çökübsə bu da uğursuz ola bilər — email əsas kanal olduğu üçün buranı udub keçirik
  }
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
  await reportToAdminLog(reason);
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
