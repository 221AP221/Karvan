"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/lib/forms";
import { requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { aznToQepik } from "@/lib/money";
import { normalizePhone } from "@/lib/phone";

const name = z.string().trim().min(2, "Müştərinin adını yazın").max(100);
const title = z.string().trim().min(2, "Adı yazın").max(150);
const phone = z
  .string()
  .optional()
  .transform((v) => (v?.trim() ? normalizePhone(v) : ""))
  .refine((v) => v !== null, "Telefon nömrəsi düzgün deyil")
  .transform((v) => v || null);
const amount = z
  .string()
  .transform((v) => Number(v.replace(",", ".")))
  .refine((v) => v > 0 && v <= 100_000, "Məbləğ düzgün deyil")
  .transform(aznToQepik);

const Recurring = z.object({
  customerName: name,
  customerPhone: phone,
  customerEmail: z.union([z.literal(""), z.email("E-poçt düzgün deyil")]).transform((v) => v || null),
  title,
  amountQepik: amount,
  firstDate: z.string().transform((v) => new Date(`${v}T09:00:00`)).refine((d) => !Number.isNaN(d.getTime()), "Tarix seçin"),
});
const Package = z.object({ customerName: name, customerPhone: phone, title, total: z.coerce.number().int().min(1, "Say yazın").max(200), autoCount: z.string().optional().transform((v) => v === "on") });
const Offer = z.object({ customerName: name, customerPhone: phone, title, terms: z.string().trim().min(5, "Şərtləri yazın").max(3000), amountQepik: amount });
const Gift = z.object({ buyerName: name, amountQepik: amount });

async function create<T>(schema: z.ZodType<T>, form: FormData, save: (data: T, profileId: string) => Promise<unknown>): Promise<FormState> {
  const profile = await requirePermission("invoices");
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Məlumat düzgün deyil" };
  await save(parsed.data, profile.id);
  revalidatePath("/dashboard/tools");
  return { ok: true };
}

export async function addRecurring(_: FormState, form: FormData) {
  return create(Recurring, form, ({ firstDate, ...data }, profileId) => db.recurringInvoice.create({ data: { ...data, nextRunAt: firstDate, profileId } }));
}
export async function addPackage(_: FormState, form: FormData) {
  return create(Package, form, (data, profileId) => db.sessionPackage.create({ data: { ...data, profileId } }));
}
export async function addOffer(_: FormState, form: FormData) {
  return create(Offer, form, (data, profileId) => db.offer.create({ data: { ...data, profileId, publicId: randomBytes(12).toString("base64url") } }));
}
export async function addGiftCard(_: FormState, form: FormData) {
  return create(Gift, form, (data, profileId) => db.giftCard.create({ data: { ...data, profileId, code: `GIFT-${randomBytes(4).toString("hex").toUpperCase()}` } }));
}

export async function toggleRecurring(id: string, active: boolean) {
  const profile = await requirePermission("invoices");
  const row = await db.recurringInvoice.findFirst({ where: { id, profileId: profile.id } });
  if (!row) return;
  // Yenidən açılanda keçmiş aylar üçün faktura yığılmasın
  await db.recurringInvoice.update({ where: { id }, data: { active, ...(active && row.nextRunAt < new Date() && { nextRunAt: new Date() }) } });
  revalidatePath("/dashboard/tools");
}

export async function markSession(id: string, delta: 1 | -1) {
  const profile = await requirePermission("invoices");
  const pack = await db.sessionPackage.findFirst({ where: { id, profileId: profile.id } });
  if (!pack) return;
  const used = Math.min(pack.total, Math.max(0, pack.used + (delta === 1 ? 1 : -1)));
  await db.sessionPackage.update({ where: { id }, data: { used } });
  revalidatePath("/dashboard/tools");
}

export async function redeemGift(id: string, _: FormState, form: FormData): Promise<FormState> {
  const profile = await requirePermission("invoices");
  const parsed = amount.safeParse(String(form.get("amount") ?? ""));
  if (!parsed.success) return { error: "Məbləğ düzgün deyil" };
  const card = await db.giftCard.findFirst({ where: { id, profileId: profile.id } });
  if (!card) return { error: "Sertifikat tapılmadı" };
  // Qalıqdan artıq istifadə paralel klikdə də mümkün olmasın
  const { count } = await db.giftCard.updateMany({ where: { id, usedQepik: { lte: card.amountQepik - parsed.data } }, data: { usedQepik: { increment: parsed.data } } });
  if (!count) return { error: "Qalıq kifayət deyil" };
  revalidatePath("/dashboard/tools");
  return { ok: true };
}
