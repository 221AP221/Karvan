// CSV xanası: Excel/Sheets-də düstur icra olunmasının qarşısını alır (=, +, -, @ ilə
// başlayan dəyərlər sətir kimi "açılır") və ayırıcı/dırnaq olan dəyərləri sitatlayır.
export function csvCell(v: unknown): string {
  const s = v === null || v === undefined ? "" : v instanceof Date ? v.toISOString().replace("T", " ").slice(0, 19) : String(v);
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",;\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}
