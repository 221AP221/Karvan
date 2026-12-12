import { getCurrentProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { isPushEndpoint } from "@/lib/push-endpoint";

export const dynamic = "force-dynamic";

type SubscriptionInput = { endpoint: string; keys: { p256dh: string; auth: string } };

export async function POST(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile) return Response.json({ error: "Giriş tələb olunur" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as SubscriptionInput | null;
  if (!isPushEndpoint(body?.endpoint) || typeof body.keys?.p256dh !== "string" || typeof body.keys?.auth !== "string") {
    return Response.json({ error: "Yanlış abunəlik məlumatı" }, { status: 400 });
  }

  await db.pushSubscription.upsert({
    where: { endpoint: body.endpoint },
    create: { profileId: profile.id, endpoint: body.endpoint, p256dh: body.keys.p256dh, auth: body.keys.auth },
    update: { profileId: profile.id, p256dh: body.keys.p256dh, auth: body.keys.auth },
  });

  // Profil başına ən çox 10 cihaz: köhnələri silinir
  const extra = await db.pushSubscription.findMany({ where: { profileId: profile.id }, orderBy: { createdAt: "desc" }, skip: 10, select: { id: true } });
  if (extra.length) await db.pushSubscription.deleteMany({ where: { id: { in: extra.map((e) => e.id) } } });

  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile) return Response.json({ error: "Giriş tələb olunur" }, { status: 401 });

  const { endpoint } = (await request.json().catch(() => ({}))) as { endpoint?: string };
  if (!endpoint) return Response.json({ error: "endpoint lazımdır" }, { status: 400 });

  await db.pushSubscription.deleteMany({ where: { endpoint, profileId: profile.id } });
  return Response.json({ ok: true });
}
