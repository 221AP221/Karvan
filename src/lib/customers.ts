import { db } from "@/lib/db";

export type Customer = {
  key: string;
  name: string;
  phone: string | null;
  invoices: number;
  paid: Record<string, number>;
  owed: Record<string, number>;
  last: Date;
};

export const customerKey = (name: string, phone: string | null) => phone || name.trim().toLowerCase();

/** Müştəri siyahısı fakturalardan qurulur: ayrıca müştəri qeydiyyatı yoxdur. */
export async function listCustomers(profileId: string): Promise<Customer[]> {
  const invoices = await db.invoice.findMany({
    where: { profileId, status: { notIn: ["DRAFT", "CANCELLED"] } },
    orderBy: { issuedAt: "desc" },
    select: { customerName: true, customerPhone: true, status: true, totalQepik: true, currency: true, issuedAt: true },
  });
  const map = new Map<string, Customer>();
  for (const i of invoices) {
    const key = customerKey(i.customerName, i.customerPhone);
    const c = map.get(key) ?? { key, name: i.customerName, phone: i.customerPhone, invoices: 0, paid: {}, owed: {}, last: i.issuedAt };
    c.invoices += 1;
    const bucket = i.status === "PAID" ? c.paid : c.owed;
    bucket[i.currency] = (bucket[i.currency] ?? 0) + i.totalQepik;
    map.set(key, c);
  }
  return [...map.values()];
}
