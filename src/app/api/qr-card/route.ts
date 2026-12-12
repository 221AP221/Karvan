import { getCurrentProfile } from "@/lib/auth";
import { renderQrCardPdf } from "@/lib/pdf/QrCardDocument";
import { LIMITS, limitByIp, tooMany } from "@/lib/rate-limit";

export async function GET() {
  const profile = await getCurrentProfile();
  if (!profile) return new Response("Giriş tələb olunur", { status: 401 });
  const limit = await limitByIp("qr-card", LIMITS.invoicePdf.max, LIMITS.invoicePdf.windowMs);
  if (!limit.ok) return tooMany(limit);

  const pdf = await renderQrCardPdf({
    name: profile.displayName,
    profession: profile.profession,
    phone: profile.phone,
    url: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/${profile.username}`,
    color: (profile.theme as { primary?: string } | null)?.primary ?? "#D6127E",
  });
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="karvan-${profile.username}-vizit.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
