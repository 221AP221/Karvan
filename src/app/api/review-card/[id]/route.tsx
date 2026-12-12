import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { getCurrentProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { maskName } from "@/lib/reviews";
import { can } from "@/lib/team";

const font = (name: string) => readFile(path.join(process.cwd(), "assets/fonts", name));

/** Rəyin Instagram story ölçüsündə (1080×1920) şəkli; rəy yalnız ödənilmiş fakturaya yazılır. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const profile = await getCurrentProfile();
  if (!profile || !can(profile.role, "reviews")) return new Response("Tapılmadı", { status: 404 });
  const review = await db.review.findFirst({ where: { id: (await params).id, profileId: profile.id, hidden: false } });
  if (!review) return new Response("Tapılmadı", { status: 404 });

  const [regular, bold] = await Promise.all([font("DejaVuSans.ttf"), font("DejaVuSans-Bold.ttf")]);
  const comment = review.comment ?? "";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 96, gap: 48, color: "#ffffff", fontFamily: "DejaVu", background: "linear-gradient(160deg, #17181c 0%, #3d0b29 55%, #d6127e 100%)" }}>
        <div style={{ display: "flex", fontSize: 96, color: "#fbbf24" }}>{"★".repeat(review.rating) + "☆".repeat(5 - review.rating)}</div>
        {comment ? <div style={{ display: "flex", fontSize: comment.length > 200 ? 44 : 60, lineHeight: 1.4 }}>{comment.length > 420 ? `${comment.slice(0, 420)}…` : comment}</div> : null}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ fontSize: 40, fontWeight: 700 }}>{maskName(review.customerName)}</div>
          <div style={{ fontSize: 32, color: "rgba(255,255,255,0.75)" }}>Ödənilmiş sifarişə yazılmış rəy</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 64 }}>
          <div style={{ fontSize: 48, fontWeight: 700 }}>{profile.displayName}</div>
          <div style={{ fontSize: 32, color: "rgba(255,255,255,0.75)" }}>{`karvan.az/${profile.username}`}</div>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1920,
      fonts: [
        { name: "DejaVu", data: regular, style: "normal", weight: 400 },
        { name: "DejaVu", data: bold, style: "normal", weight: 700 },
      ],
      headers: { "Cache-Control": "private, no-store", "Content-Disposition": `inline; filename="karvan-rey.png"` },
    },
  );
}
