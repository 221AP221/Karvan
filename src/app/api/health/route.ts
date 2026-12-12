import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Xarici monitorinq üçün vəziyyət nöqtəsi (NFR-REL-05, NFR-OPS-04).
 * 200 — sistem işləkdir, 503 — baza cavab vermir. Daxili məlumat (vaxt, gecikmə) qaytarmır.
 */
export async function GET() {
  let ok = true;
  try {
    await db.$queryRaw`SELECT 1`;
  } catch {
    ok = false;
  }
  return Response.json({ ok }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
