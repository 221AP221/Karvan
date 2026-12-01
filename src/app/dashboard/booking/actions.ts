"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { requirePermission } from "@/lib/auth";
import { DEFAULT_DURATION_MIN, occupiedMinutes, parseDay, parseTime, slotIsFree } from "@/lib/booking";
import { db } from "@/lib/db";
import { normalizePhone } from "@/lib/phone";
import { type FormState, firstError } from "@/lib/forms";

const BlockInput = z
  .object({
    day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tarix seçin"),
    allDay: z.union([z.literal("on"), z.undefined()]).transform((v) => v === "on"),
    start: z.string(),
    end: z.string(),
    note: z.string().trim().max(120).transform((v) => v || null),
  })
  .transform((v, ctx) => {
    const [y, m, d] = v.day.split("-").map(Number);
    if (v.allDay) return { start: new Date(y, m - 1, d), end: new Date(y, m - 1, d + 1), note: v.note };
    const from = parseTime(v.start);
    const to = parseTime(v.end);
    if (from === null || to === null) {
      ctx.addIssue({ code: "custom", message: "Saatları SS:DD formatında yazın" });
      return z.NEVER;
    }
    if (to <= from) {
      ctx.addIssue({ code: "custom", message: "Bitmə saatı başlama saatından sonra olmalıdır" });
      return z.NEVER;
    }
    return { start: new Date(y, m - 1, d, 0, from), end: new Date(y, m - 1, d, 0, to), note: v.note };
  });

export async function blockSlot(_: FormState, form: FormData): Promise<FormState> {
  const profile = await requirePermission("services");
  const parsed = BlockInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstError(parsed.error) };

  await db.blockedSlot.create({ data: { profileId: profile.id, ...parsed.data } });
  revalidatePath("/dashboard/booking");
  return { ok: true };
}

export async function unblockSlot(id: string) {
  const profile = await requirePermission("services");
  await db.blockedSlot.deleteMany({ where: { id, profileId: profile.id } });
  revalidatePath("/dashboard/booking");
}

const ManualBookingInput = z.object({
  customerName: z.string().trim().min(2, "Müştərinin adını yazın").max(100),
  customerPhone: z
    .string()
    .trim()
    .transform((v) => (v ? normalizePhone(v) : ""))
    .refine((v) => v !== null, "Telefon nömrəsi düzgün deyil")
    .transform((v) => v || ""),
  serviceId: z.string().trim().transform((v) => v || null),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tarix seçin"),
  time: z.string().refine((v) => parseTime(v) !== null, "Saat seçin"),
  note: z.string().trim().max(500).transform((v) => v || null),
});

/**
 * Satıcı başqa kanaldan (zəng, İnstagram və s.) gələn müştərini özü əlavə edir (FR-REZ-12).
 * Adi sifariş kimi yaradılır — status birbaşa Təsdiqlənib, Sifarişlər siyahısında da görünür,
 * üzərindən lazım olsa faktura da yaradıla bilər. `addedBySeller` mənbəni ayırd edir.
 */
export async function addManualBooking(_: FormState, form: FormData): Promise<FormState> {
  const profile = await requirePermission("services");
  const parsed = ManualBookingInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const input = parsed.data;

  const day = parseDay(input.day);
  const minutes = parseTime(input.time);
  if (!day || minutes === null) return { error: "Tarix və ya saat düzgün deyil" };

  const service = input.serviceId
    ? await db.service.findFirst({ where: { id: input.serviceId, profileId: profile.id } })
    : null;
  if (input.serviceId && !service) return { error: "Xidmət tapılmadı" };

  const durationMin = service?.durationMin ?? DEFAULT_DURATION_MIN;
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);
  const end = service
    ? new Date(start.getTime() + occupiedMinutes(service, durationMin, service.location) * 60000)
    : new Date(start.getTime() + durationMin * 60000);

  if (!(await slotIsFree(profile.id, start, end))) {
    return { error: "Bu vaxt artıq tutulub. Başqa saat seçin." };
  }

  await db.order.create({
    data: {
      profileId: profile.id,
      serviceId: service?.id ?? null,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      note: input.note,
      status: "APPROVED",
      scheduledAt: start,
      scheduledEndAt: end,
      addedBySeller: true,
    },
  });
  await logActivity({
    userId: profile.userId,
    email: profile.user.email,
    profileId: profile.id,
    actor: profile.actor,
    action: "manual_booking_add",
    details: `${input.customerName} · ${input.day} ${input.time}`,
  });
  revalidatePath("/dashboard/booking");
  revalidatePath("/dashboard/orders");
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
