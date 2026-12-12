"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";

export async function saveNote(key: string, form: FormData) {
  const profile = await requirePermission("invoices");
  const note = String(form.get("note") ?? "").trim().slice(0, 500);
  const where = { profileId_customerKey: { profileId: profile.id, customerKey: key } };
  if (!note) await db.customerNote.deleteMany({ where: { profileId: profile.id, customerKey: key } });
  else await db.customerNote.upsert({ where, create: { profileId: profile.id, customerKey: key, note }, update: { note } });
  revalidatePath("/dashboard/customers");
}

/** Müştəri kabinetinin gizli linkini yaradır (varsa dəyişmir). */
export async function createPortal(key: string) {
  const profile = await requirePermission("invoices");
  await db.customerPortal.upsert({
    where: { profileId_customerKey: { profileId: profile.id, customerKey: key } },
    create: { token: randomBytes(24).toString("base64url"), profileId: profile.id, customerKey: key },
    update: {},
  });
  revalidatePath("/dashboard/customers");
}
