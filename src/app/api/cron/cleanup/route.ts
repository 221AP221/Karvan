import { runAutomations } from "@/lib/automations";
import { runInactivityCleanup } from "@/lib/inactivity";
import { runOverdueCheck } from "@/lib/overdue";
import { runRecurring } from "@/lib/recurring";
import { runReminders } from "@/lib/reminders";
import { runRetentionCleanup } from "@/lib/retention";
import { safeEqual } from "@/lib/safe-equal";

export const dynamic = "force-dynamic";

/**
 * Passiv hesabların təmizlənməsi (gündəlik cron ilə çağırılır).
 *
 *   curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://karvan.az/api/cron/cleanup
 *
 * `CRON_SECRET` təyin edilməyibsə, nöqtə bağlıdır — təsadüfən işə düşə bilməz.
 * `?dryRun=1` yalnız hesablayır, heç nə silmir.
 */
async function handle(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "CRON_SECRET təyin edilməyib" }, { status: 503 });

  const header = request.headers.get("authorization") ?? "";
  if (!safeEqual(header, `Bearer ${secret}`)) return new Response("Not found", { status: 404 });

  const dryRun = new URL(request.url).searchParams.get("dryRun") === "1";
  const result = await runInactivityCleanup({ dryRun });
  // NFR-PRV-05: hesab təmizləməsindən kənar saxlama-müddəti işləri — dryRun-da işə düşmür,
  // çünki sadəcə köhnə sessiya/analitika/bildiriş sətirlərini silir, riskli dəyişiklik deyil.
  const retention = dryRun ? null : await runRetentionCleanup();
  // FR-BLD-04/FR-FAK-15: son tarixi keçmiş fakturaları OVERDUE edir — dryRun-da işə düşmür.
  const overdue = dryRun ? null : await runOverdueCheck();
  const recurring = dryRun ? null : await runRecurring();
  const reminders = dryRun ? null : await runReminders();
  const automations = dryRun ? null : await runAutomations();
  return Response.json(
    { dryRun, checked: result.checked, warned: result.warned.length, deleted: result.deleted.length, retention, overdue, recurring, reminders, automations },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export const POST = handle;
export const GET = handle;
