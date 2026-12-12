"use server";

import { normalizePhone } from "@/lib/phone";
import { logActivity } from "@/lib/activity";
import { revalidatePath } from "next/cache";
import { SERVICE_TEMPLATES } from "@/lib/service-templates";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePermission, requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { notify } from "@/lib/notifications";
import { refreshRating } from "@/lib/reviews";
import { deleteMediaByUrl, ownedMediaUrl } from "@/lib/media";
import { PLAN_LIMITS } from "@/lib/plans";
import { InvoiceLimitError, createInvoice, invoiceUrl, sendDraftInvoice } from "@/lib/invoices";
import { depositState, paidQepik } from "@/lib/deposit";
import { aznToQepik, formatMoney, isCurrency } from "@/lib/money";
import { sendEmail } from "@/lib/notify";
import { SERVICE_CATEGORIES } from "@/lib/services";
import { parseTime } from "@/lib/booking";

import { type FormState, firstError } from "@/lib/forms";

export type { FormState };

// Xidmətlər

const durationPart = (max: number, label: string) =>
  z
    .string()
    .trim()
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || (Number.isInteger(v) && v >= 0 && v <= max), `${label} 0-${max} arası tam ədəd olmalıdır`)
    .transform((v) => v || null);

const ServiceInput = z
  .object({
    title: z.string().trim().min(2, "Xidmətin adını yazın").max(100),
    category: z.string().refine((v) => SERVICE_CATEGORIES.some((c) => c.key === v), "Xidmətin növünü seçin"),
    customCategory: z.string().trim().max(40).optional().transform((v) => v || null),
    imageUrl: z.string().optional().transform((v) => v || null),
    description: z.string().trim().max(600).transform((v) => v || null),
    priceType: z.enum(["FIXED", "NEGOTIABLE"]),
    amount: z.string().trim(),
    currency: z.string().refine(isCurrency, "Valyuta düzgün deyil"),
    durationDays: durationPart(31, "Gün"),
    durationWeeks: durationPart(52, "Həftə"),
    durationMonths: durationPart(36, "Ay"),
    // Rezervasiya: seans müddəti (dəq) və məkan tipi (FR-REZ-02, FR-REZ-07)
    durationMin: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() ? Number(v) : null))
      .refine((v) => v === null || (Number.isInteger(v) && v >= 5 && v <= 600), "Seans müddəti 5-600 dəqiqə aralığında olmalıdır"),
    location: z.enum(["SELLER", "CUSTOMER", "ONLINE"]).default("ONLINE"),
    // Beh (FR-BEH-01/02/05): boş = beh tələb olunmur
    depositPercent: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() ? Number(v) : null))
      .refine((v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 99), "Beh faizi 1-99 aralığında olmalıdır"),
    cancelWindowHours: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() ? Number(v) : 24))
      .refine((v) => Number.isInteger(v) && v >= 0 && v <= 720, "Ləğv pəncərəsi 0-720 saat aralığında olmalıdır"),
    // Məkan: ünvan mətni və xəritə linki
    address: z.string().trim().max(200).optional().transform((v) => v || null),
    mapUrl: z
      .string()
      .trim()
      .optional()
      .transform((v) => v || null)
      .refine((v) => v === null || /^https:\/\//.test(v), "Xəritə linki https:// ilə başlamalıdır"),
    // Qalereya: gizli sahədən JSON massiv kimi gəlir
    gallery: z
      .string()
      .optional()
      .transform((v) => {
        if (!v) return [] as string[];
        const parsed = JSON.parse(v) as unknown;
        return Array.isArray(parsed) ? parsed.filter((u): u is string => typeof u === "string").slice(0, 8) : [];
      }),
    // Rezervasiya (FR-REZ-12): hər xidmətin öz iş günü/saatı/buferi. workDays çoxsaylı checkbox
    // olduğu üçün Object.fromEntries(form)-a düşmür — saveService-də ayrıca form.getAll ilə oxunur.
    bookingEnabled: z.union([z.literal("on"), z.undefined()]).transform((v) => v === "on"),
    workStart: z
      .string()
      .optional()
      .transform((v) => v || "09:00")
      .refine((v) => parseTime(v) !== null, "İş başlama saatı SS:DD formatında olmalıdır"),
    workEnd: z
      .string()
      .optional()
      .transform((v) => v || "18:00")
      .refine((v) => parseTime(v) !== null, "İş bitmə saatı SS:DD formatında olmalıdır"),
    bufferMin: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() ? Number(v) : 0))
      .refine((v) => Number.isInteger(v) && v >= 0 && v <= 240, "Ara (bufer) 0-240 dəqiqə aralığında olmalıdır"),
    travelBufferMin: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() ? Number(v) : 0))
      .refine((v) => Number.isInteger(v) && v >= 0 && v <= 240, "Yol buferi 0-240 dəqiqə aralığında olmalıdır"),
  })
  .transform(({ amount, ...rest }, ctx) => {
    if (rest.category === "other" && !rest.customCategory) {
      ctx.addIssue({ code: "custom", message: "“Digər” üçün xidmətin növünü yazın" });
      return z.NEVER;
    }
    if (rest.category !== "other") rest.customCategory = null;
    const value = Number(amount.replace(",", "."));
    if (rest.priceType === "FIXED" && !(value > 0)) {
      ctx.addIssue({ code: "custom", message: "Sabit qiymətli xidmət üçün məbləğ yazın" });
      return z.NEVER;
    }
    if (rest.bookingEnabled && parseTime(rest.workEnd)! <= parseTime(rest.workStart)!) {
      ctx.addIssue({ code: "custom", message: "İşin bitmə saatı başlama saatından sonra olmalıdır" });
      return z.NEVER;
    }
    // Strukturlu müddət yazılanda köhnə sərbəst mətn silinir
    const structured = rest.durationDays || rest.durationWeeks || rest.durationMonths;
    return {
      ...rest,
      amountQepik: amount && value > 0 ? aznToQepik(value) : null,
      ...(structured ? { duration: null } : {}),
    };
  });

export async function saveService(_: FormState, form: FormData): Promise<FormState> {
  const profile = await requirePermission("services");
  const parsed = ServiceInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstError(parsed.error) };

  // workDays checkbox-lardan gəlir (çoxsaylı sahə): "1,3,5" kimi saxlanılır
  const workDays = form
    .getAll("workDays")
    .map((d) => Number(d))
    .filter((d) => d >= 1 && d <= 7)
    .sort((a, b) => a - b);
  if (parsed.data.bookingEnabled && workDays.length === 0) return { error: "Rezervasiya üçün ən azı bir iş günü seçin" };

  // Şəkil yalnız bu satıcının yüklədiyi fayl ola bilər; dəyişəndə köhnəsi silinir
  const { gallery, ...rest } = parsed.data;
  const data = { ...rest, workDays: workDays.join(",") || "1,2,3,4,5", imageUrl: await ownedMediaUrl(profile.id, parsed.data.imageUrl) };
  // Qalereya şəkilləri də yalnız bu satıcıya aid ola bilər
  const galleryUrls = (await Promise.all(gallery.map((url) => ownedMediaUrl(profile.id, url)))).filter((u): u is string => Boolean(u));
  const id = form.get("id");
  if (typeof id === "string" && id) {
    const before = await db.service.findFirst({ where: { id, profileId: profile.id }, select: { imageUrl: true, gallery: { select: { url: true } } } });
    if (before && before.imageUrl !== data.imageUrl) await deleteMediaByUrl(profile.id, before.imageUrl);
    // Siyahıdan çıxarılan şəkillər saxlamadan da silinir
    for (const old of before?.gallery ?? []) if (!galleryUrls.includes(old.url)) await deleteMediaByUrl(profile.id, old.url);
    await db.service.updateMany({ where: { id, profileId: profile.id }, data });
    await db.serviceImage.deleteMany({ where: { serviceId: id } });
    if (galleryUrls.length) {
      await db.serviceImage.createMany({ data: galleryUrls.map((url, position) => ({ serviceId: id, url, position })) });
    }
    await logActivity({ userId: profile.userId, email: profile.user.email, profileId: profile.id, actor: profile.actor, action: "service_update", details: parsed.data.title });
  } else {
    const count = await db.service.count({ where: { profileId: profile.id } });
    const limit = PLAN_LIMITS[profile.user.subscription?.plan ?? "FREE"].services;
    if (count >= limit) return { error: `Planınızda ən çox ${limit} xidmət əlavə etmək olar. Daha çoxu üçün yuxarı plana keçin.` };
    await db.service.create({
      data: {
        ...data,
        profileId: profile.id,
        position: count,
        gallery: { create: galleryUrls.map((url, position) => ({ url, position })) },
      },
    });
    await logActivity({ userId: profile.userId, email: profile.user.email, profileId: profile.id, actor: profile.actor, action: "service_create", details: parsed.data.title });
  }
  revalidatePath(`/${profile.username}`);
  redirect("/dashboard/services");
}

/** Peşə şablonundan gizli xidmət yaradır və redaktəyə aparır. */
export async function createFromTemplate(key: string) {
  const profile = await requirePermission("services");
  const template = SERVICE_TEMPLATES.find((t) => t.key === key);
  if (!template) return;
  const count = await db.service.count({ where: { profileId: profile.id } });
  if (count >= PLAN_LIMITS[profile.user.subscription?.plan ?? "FREE"].services) redirect("/dashboard/billing");
  const service = await db.service.create({ data: { ...template.data, profileId: profile.id, position: count, isActive: false } });
  await logActivity({ userId: profile.userId, email: profile.user.email, profileId: profile.id, actor: profile.actor, action: "service_create", details: template.data.title });
  redirect(`/dashboard/services/${service.id}`);
}

export async function toggleService(id: string) {
  const profile = await requirePermission("services");
  const service = await db.service.findFirst({ where: { id, profileId: profile.id } });
  if (!service) return;
  await db.service.update({ where: { id }, data: { isActive: !service.isActive } });
  await logActivity({ userId: profile.userId, email: profile.user.email, profileId: profile.id, actor: profile.actor, action: "service_toggle", details: `${service.title}: ${service.isActive ? "gizlədildi" : "göstərildi"}` });
  revalidatePath("/dashboard/services");
  revalidatePath(`/${profile.username}`);
}

export async function deleteService(id: string) {
  const profile = await requirePermission("services");
  const removed = await db.service.findFirst({ where: { id, profileId: profile.id }, select: { title: true, imageUrl: true } });
  await db.service.deleteMany({ where: { id, profileId: profile.id } });
  if (removed?.imageUrl) await deleteMediaByUrl(profile.id, removed.imageUrl);
  if (removed) await logActivity({ userId: profile.userId, email: profile.user.email, profileId: profile.id, actor: profile.actor, action: "service_delete", details: removed.title });
  revalidatePath("/dashboard/services");
  revalidatePath(`/${profile.username}`);
}

// Sifarişlər

export async function approveOrder(_: FormState, form: FormData): Promise<FormState> {
  const profile = await requirePermission("orders");
  const order = await db.order.findFirst({
    where: { id: String(form.get("orderId")), profileId: profile.id, status: "PENDING_APPROVAL" },
    include: { service: true },
  });
  if (!order) return { error: "Sifariş tapılmadı" };

  const amount = Number(String(form.get("amount") ?? "").replace(",", "."));
  if (!(amount > 0)) return { error: "Məbləğ yazın" };
  const dueDays = Number(form.get("dueDays") ?? 3);

  // FR-SIF-10: statusu burada, faktura yaranmadan ƏVVƏL "tuturuq" — ikinci (paralel) klik
  // artıq APPROVED statusu tapıb aydın mesajla dayanır, ikinci faktura yaratmağa çatmır.
  const claimed = await db.order.updateMany({ where: { id: order.id, profileId: profile.id, status: "PENDING_APPROVAL" }, data: { status: "APPROVED" } });
  if (claimed.count === 0) return { error: "Bu sifariş artıq təsdiqlənib" };

  let invoiceId: string;
  try {
    const invoice = await createInvoice({
      profileId: profile.id,
      orderId: order.id,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      customerEmail: order.customerEmail,
      items: [
        { title: order.service?.title ?? "Xidmət", quantity: order.quantity, unitQepik: aznToQepik(amount) },
      ],
      currency: order.service?.currency ?? "AZN",
      dueAt: new Date(Date.now() + dueDays * 86_400_000),
      note: order.note,
      onLimit: "draft",
    });
    invoiceId = invoice.id;
  } catch (error) {
    // Faktura yaranmadısa "tutmanı" geri qaytarırıq ki, sifariş yenidən təsdiqlənə bilsin
    await db.order.updateMany({ where: { id: order.id, profileId: profile.id, status: "APPROVED" }, data: { status: "PENDING_APPROVAL" } });
    if (error instanceof InvoiceLimitError) return { error: error.message };
    throw error;
  }
  await logActivity({ userId: profile.userId, email: profile.user.email, profileId: profile.id, actor: profile.actor, action: "order_approve", details: `${order.customerName} · ${amount} ${order.service?.currency ?? "AZN"}` });
  redirect(`/dashboard/invoices/${invoiceId}`);
}

export async function rejectOrder(id: string) {
  const profile = await requirePermission("orders");
  await db.order.updateMany({
    where: { id, profileId: profile.id, status: "PENDING_APPROVAL" },
    data: { status: "REJECTED" },
  });
  await logActivity({ userId: profile.userId, email: profile.user.email, profileId: profile.id, actor: profile.actor, action: "order_reject" });
  revalidatePath("/dashboard", "layout");
}

// Fakturalar

const InvoiceInput = z.object({
  customerName: z.string().trim().min(2, "Müştərinin adını yazın").max(100),
  customerPhone: z
    .string()
    .transform((v) => (v.trim() ? normalizePhone(v) : ""))
    .refine((v) => v !== null, "Telefon nömrəsi düzgün deyil")
    .transform((v) => v || null),
  customerEmail: z
    .union([z.literal(""), z.email("E-poçt düzgün deyil")])
    .optional()
    .transform((v) => v || null),
  dueDate: z
    .string()
    .transform((v) => (v ? new Date(`${v}T23:59:59`) : null))
    .refine((d) => d === null || !Number.isNaN(d.getTime()), "Tarix düzgün deyil"),
  note: z.string().trim().max(500).transform((v) => v || null),
  currency: z.string().refine(isCurrency, "Valyuta düzgün deyil"),
  items: z
    .string()
    .transform((v) => JSON.parse(v) as unknown)
    .pipe(
      z
        .array(
          z.object({
            title: z.string().trim().min(1, "Hər sətirdə xidmətin adı olmalıdır"),
            quantity: z.coerce.number().int().min(1, "Say ən azı 1 olmalıdır"),
            unitPrice: z.coerce.number().positive("Qiymət 0-dan böyük olmalıdır").max(10_000_000, "Qiymət çox böyükdür"),
          }),
        )
        .min(1, "Ən azı bir sətir əlavə edin")
        .max(50, "Ən çox 50 sətir əlavə edə bilərsiniz"),
    ),
});

export async function createInvoiceAction(_: FormState, form: FormData): Promise<FormState> {
  const profile = await requirePermission("invoices");
  const parsed = InvoiceInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { items, dueDate, currency, ...rest } = parsed.data;

  let invoiceId: string;
  try {
    // Panelin özündə əl ilə yaradılan faktura: limit dolubsa iş itmir, qaralama kimi saxlanılır (FR-FAK-16)
    const invoice = await createInvoice({
      ...rest,
      profileId: profile.id,
      dueAt: dueDate,
      currency,
      items: items.map((i) => ({ title: i.title, quantity: i.quantity, unitQepik: aznToQepik(i.unitPrice) })),
      onLimit: "draft",
    });
    invoiceId = invoice.id;
    await logActivity({
      userId: profile.userId,
      email: profile.user.email,
      profileId: profile.id,
      actor: profile.actor,
      action: "invoice_create",
      details: `${invoice.number} · ${rest.customerName}${invoice.status === "DRAFT" ? " · limit dolub, qaralama" : ""}`,
    });
  } catch (error) {
    if (error instanceof InvoiceLimitError) return { error: error.message };
    throw error;
  }
  redirect(`/dashboard/invoices/${invoiceId}`);
}

/** FR-FAK-17: qaralama qalmış faktura üçün göndərməyə cəhd (plan yüksəlib və ya yeni ay başlayıbsa). */
export async function sendDraftInvoiceAction(id: string) {
  const profile = await requirePermission("invoices");
  try {
    await sendDraftInvoice(profile.id, id);
    await logActivity({ userId: profile.userId, email: profile.user.email, profileId: profile.id, actor: profile.actor, action: "invoice_send_draft", details: id });
  } catch (error) {
    if (!(error instanceof InvoiceLimitError)) throw error;
  }
  revalidatePath(`/dashboard/invoices/${id}`);
}

/** Beh alındı: faktura bağlanmır, yalnız ilkin ödəniş qeydə alınır (FR-BEH-03/04). */
export async function markDepositPaid(id: string) {
  const profile = await requirePermission("invoices");
  const invoice = await db.invoice.findFirst({
    where: { id, profileId: profile.id },
    include: { payments: { select: { amountQepik: true, status: true, kind: true } } },
  });
  if (!invoice?.depositQepik || invoice.status === "PAID" || invoice.status === "CANCELLED") return;
  const state = depositState(invoice, invoice.payments);
  if (!state || state.depositPaid) return;

  await db.payment.create({
    data: { invoiceId: id, provider: "manual", amountQepik: state.required - state.paid, kind: "DEPOSIT", status: "SUCCEEDED" },
  });
  // Müştəri "ödədim" demişdisə, status yenidən gözləməyə qayıdır: qalıq hələ gəlməyib
  if (invoice.status === "CLAIMED_PAID") await db.invoice.update({ where: { id }, data: { status: "SENT" } });
  await logActivity({ userId: profile.userId, email: profile.user.email, profileId: profile.id, actor: profile.actor, action: "deposit_paid", details: invoice.number });
  revalidatePath(`/dashboard/invoices/${id}`);
  revalidatePath(`/i/${invoice.publicId}`);
}

export async function markInvoicePaid(id: string) {
  const profile = await requirePermission("invoices");
  const invoice = await db.invoice.findFirst({
    where: { id, profileId: profile.id },
    include: { payments: { select: { amountQepik: true, status: true, kind: true } } },
  });
  if (!invoice || invoice.status === "PAID" || invoice.status === "CANCELLED") return;

  // FR-ODN-07 / NFR-REL-07: statusu atomik "tuturuq" — ikinci (paralel) çağırış `count: 0` görüb
  // çıxır, ikinci Payment sətri yaratmır. Oxu/hesablama bundan sonra edilir.
  const claimed = await db.invoice.updateMany({
    where: { id, profileId: profile.id, status: { notIn: ["PAID", "CANCELLED"] } },
    data: { status: "PAID", paidAt: new Date() },
  });
  if (claimed.count === 0) return;

  // Beh artıq alınıbsa, qalan məbləğ "qalıq" kimi yazılır (FR-BEH-04)
  const already = paidQepik(invoice.payments);
  const rest = Math.max(0, invoice.totalQepik - already);
  if (rest > 0) {
    await db.payment.create({
      data: { invoiceId: id, provider: "manual", amountQepik: rest, kind: already > 0 ? ("BALANCE" as const) : ("FULL" as const), status: "SUCCEEDED" },
    });
  }
  await logActivity({ userId: profile.userId, email: profile.user.email, profileId: profile.id, actor: profile.actor, action: "invoice_paid", details: invoice.number });

  // Müştəri e-poçt yazıbsa, ödəniş qəbzi ona da göndərilir (kanal qoşulmayıbsa, sakitcə ötürülür)
  if (invoice.customerEmail) {
    await sendEmail({
      to: invoice.customerEmail,
      subject: `Ödəniş qəbzi: ${invoice.number}`,
      text: `Salam ${invoice.customerName}!\n\n${profile.displayName} tərəfindən ${invoice.number} nömrəli faktura üzrə ${formatMoney(invoice.totalQepik, invoice.currency)} ödənişiniz təsdiqləndi.\n\nFaktura: ${invoiceUrl(invoice.publicId)}`,
    });
  }

  // Ödəniş təsdiqləndi: satıcıya qeyd, müştəriyə isə faktura səhifəsində rəy forması açılır
  await notify({
    profileId: profile.id,
    event: "PAYMENT_CONFIRMED",
    title: `Ödəniş təsdiqləndi: ${invoice.number}`,
    body: `${invoice.customerName} üzrə ${invoice.number} nömrəli faktura ödənilmiş kimi işarələndi. Müştəri indi faktura səhifəsində rəy yaza bilər.`,
    linkPath: "/dashboard/invoices",
    entityId: invoice.id,
  });
  revalidatePath(`/dashboard/invoices/${id}`);
  revalidatePath(`/i/${invoice.publicId}`);
}

export async function cancelInvoice(id: string) {
  const profile = await requirePermission("invoices");
  await db.invoice.updateMany({
    where: { id, profileId: profile.id, status: { notIn: ["PAID", "CANCELLED"] } },
    data: { status: "CANCELLED" },
  });
  await logActivity({ userId: profile.userId, email: profile.user.email, profileId: profile.id, actor: profile.actor, action: "invoice_cancel", details: id });
  revalidatePath(`/dashboard/invoices/${id}`);
}

export async function reopenInvoice(id: string) {
  const profile = await requirePermission("invoices");
  await db.invoice.updateMany({
    where: { id, profileId: profile.id, status: "CLAIMED_PAID" },
    data: { status: "SENT" },
  });
  await logActivity({ userId: profile.userId, email: profile.user.email, profileId: profile.id, actor: profile.actor, action: "invoice_reopen", details: id });
  revalidatePath(`/dashboard/invoices/${id}`);
}

/**
 * Faktura silinir. Sətirləri, ödənişləri, xatırlatmaları və rəyi baza özü silir (cascade).
 * Aylıq limit geri qayıtmır: sayğac ayrıca saxlanılır (src/lib/invoices.ts).
 */
export async function deleteInvoice(id: string) {
  const profile = await requirePermission("invoices");
  const invoice = await db.invoice.findFirst({
    where: { id, profileId: profile.id },
    select: { id: true, number: true, publicId: true, status: true, totalQepik: true, currency: true, review: { select: { id: true } } },
  });
  if (!invoice) return;
  await db.invoice.delete({ where: { id: invoice.id } });
  // Rəy də silindi: satıcının reytinqi yenidən hesablanır
  if (invoice.review) await refreshRating(profile.id);
  // Silinmə (xüsusən ödənilmiş fakturada, bax FR-FAK-11) geri qaytarılmır: məbləğ və rəyin
  // olub-olmaması jurnalda qalır ki, sonradan "niyə gəlir dəyişdi" sualına cavab tapılsın.
  const details = [
    invoice.number,
    invoice.status === "PAID" ? `ÖDƏNİLMİŞ · ${formatMoney(invoice.totalQepik, invoice.currency)}` : null,
    invoice.review ? "rəy də silindi" : null,
  ].filter(Boolean).join(" · ");
  await logActivity({ userId: profile.userId, email: profile.user.email, profileId: profile.id, actor: profile.actor, action: "invoice_delete", details });
  revalidatePath("/dashboard/invoices");
  revalidatePath("/dashboard");
  revalidatePath(`/i/${invoice.publicId}`);
  redirect("/dashboard/invoices");
}
