import { db } from "@/lib/db";

/**
 * FR-BLD-04/FR-BLD-11/FR-FAK-15: son tarixi keçmiş SENT/VIEWED fakturaları OVERDUE edir.
 * `effectiveStatus()` (src/lib/invoice-status.ts) bunu oxuma zamanı hesablayaraq UI-ni
 * dərhal düzgün göstərir; bu funksiya isə vəziyyəti bazada da qalıcı edir (hesabatlar,
 * filtrlər və bildirişlər üçün), cron ilə çağırılır.
 */
export async function runOverdueCheck() {
  const { count } = await db.invoice.updateMany({
    where: { status: { in: ["SENT", "VIEWED"] }, dueAt: { lt: new Date() } },
    data: { status: "OVERDUE" },
  });
  return { markedOverdue: count };
}
