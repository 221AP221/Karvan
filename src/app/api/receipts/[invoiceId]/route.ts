import { getCurrentProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/team";

export async function GET(_: Request, { params }: { params: Promise<{ invoiceId: string }> }) {
  const profile = await getCurrentProfile();
  if (!profile || !can(profile.role, "invoices")) return new Response("Tapılmadı", { status: 404 });
  const receipt = await db.paymentReceipt.findFirst({ where: { invoiceId: (await params).invoiceId, invoice: { profileId: profile.id } } });
  if (!receipt) return new Response("Tapılmadı", { status: 404 });
  return new Response(new Uint8Array(receipt.data), {
    headers: { "Content-Type": receipt.mime, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
