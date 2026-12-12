/** Rüblük aylıq orta dövriyyə bundan çox olanda POS məcburidir (DVX, 28.04.2025). */
export const POS_THRESHOLD_QEPIK = 200_000;

const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

/** Son 12 ayın ödənişləri, ən yeni ay birinci. */
export function monthlyTurnover(invoices: { totalQepik: number; paidAt: Date | null }[], now = new Date()) {
  const months = Array.from({ length: 12 }, (_, i) => ({ month: key(new Date(now.getFullYear(), now.getMonth() - i, 1)), qepik: 0 }));
  for (const inv of invoices) {
    const row = inv.paidAt && months.find((m) => m.month === key(inv.paidAt!));
    if (row) row.qepik += inv.totalQepik;
  }
  return months;
}

/** Cari rübün keçmiş (və cari) aylarının orta dövriyyəsi. */
export function quarterAverage(months: { qepik: number }[], now = new Date()) {
  const count = (now.getMonth() % 3) + 1;
  return Math.round(months.slice(0, count).reduce((sum, m) => sum + m.qepik, 0) / count);
}
