import { getCurrentProfile } from "@/lib/auth";
import { csvCell } from "@/lib/csv";
import { listCustomers } from "@/lib/customers";
import { can } from "@/lib/team";

const money = (t: Record<string, number>) => Object.entries(t).map(([c, q]) => `${(q / 100).toFixed(2)} ${c}`).join(" + ");

export async function GET() {
  const profile = await getCurrentProfile();
  if (!profile || !can(profile.role, "invoices")) return new Response("Tapılmadı", { status: 404 });
  const rows = (await listCustomers(profile.id)).map((c) => [c.name, c.phone, c.invoices, money(c.paid), money(c.owed), c.last]);
  const body = [["Ad", "Telefon", "Faktura sayı", "Ödənilib", "Borc", "Son faktura"], ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n");
  return new Response("\uFEFF" + body, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="musteriler.csv"', "Cache-Control": "no-store" },
  });
}
