import { db } from "@/lib/db";
import { safeEqual } from "@/lib/safe-equal";

export const dynamic = "force-dynamic";

/**
 * Özünü-monitorinq cron-u (scripts/self-monitor.mjs) sağlamlıq yoxlaması uğursuz olduqda
 * bunu admin jurnalına yazır (NFR-REL-05/NFR-OPS-04). Əsas xəbərdarlıq kanalı yenə e-poçtdur —
 * bu, yalnız admin paneldə tarixçə göstərmək üçündür və DB əlçatmaz olarsa özü də işləməyəcək.
 *
 *   curl -X POST -H "Authorization: Bearer $CRON_SECRET" -d '{"reason":"..."}' https://karvan.az/api/cron/monitor-report
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "CRON_SECRET təyin edilməyib" }, { status: 503 });

  const header = request.headers.get("authorization") ?? "";
  if (!safeEqual(header, `Bearer ${secret}`)) return new Response("Not found", { status: 404 });

  const body = await request.json().catch(() => ({}));
  const reason = typeof body?.reason === "string" ? body.reason.slice(0, 500) : "naməlum";

  await db.adminLog.create({
    data: { adminEmail: "system", action: "health_check_failed", targetType: "system", targetId: "health", details: reason },
  });

  return Response.json({ ok: true });
}
