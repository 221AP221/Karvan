"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { DateField } from "@/components/DateField";
import { PhoneInput } from "@/components/PhoneInput";
import { Select } from "@/components/Select";
import { Field, inputClass } from "@/components/ui";
import { addManualBooking } from "./actions";

export type BookableService = { id: string; title: string };

/**
 * Başqa kanaldan (zəng, İnstagram və s.) sizdə yer tutan müştərini bura yazır: slot tutulur
 * və adi sifariş kimi Sifarişlər siyahısında da görünür (FR-REZ-12).
 */
export function AddBookingForm({ services, defaultDay }: { services: BookableService[]; defaultDay: string }) {
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState(defaultDay);
  const [serviceId, setServiceId] = useState("");

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--brand)] px-3.5 py-2 text-sm font-semibold text-white transition hover:opacity-90"
      >
        <Plus size={15} aria-hidden /> Bron əlavə et
      </button>
    );
  }

  return (
    <div className="rounded-2xl border border-[var(--brand)]/40 bg-white p-5">
      <div className="mb-1 flex items-center justify-between gap-3">
        <h2 className="font-semibold">Bron əlavə et</h2>
        <button type="button" onClick={() => setOpen(false)} className="grid h-8 w-8 place-items-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600" aria-label="Bağla">
          <X size={16} aria-hidden />
        </button>
      </div>
      <p className="mb-4 text-sm text-gray-500">
        Başqa kanalda (zəng, İnstagram və s.) sizdə yer tutan müştərini bura yazın — vaxt tutulur və Sifarişlər siyahısında da görünür.
      </p>

      <ActionForm action={addManualBooking} submitLabel="Əlavə et" successMessage="Bron əlavə olundu" resetOnSuccess>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Müştərinin adı" name="customerName" required />
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">Telefon (istəyə bağlı)</span>
            <PhoneInput name="customerPhone" tone="panel" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">Xidmət (istəyə bağlı)</span>
            <Select
              name="serviceId"
              value={serviceId}
              onChange={setServiceId}
              ariaLabel="Xidmət"
              placeholder="Seçilməyib"
              options={[{ value: "", label: "Seçilməyib" }, ...services.map((s) => ({ value: s.id, label: s.title }))]}
            />
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">Tarix</span>
            <DateField name="day" value={day} onChange={setDay} ariaLabel="Tarix" required />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">Saat</span>
            <input name="time" type="time" required defaultValue="09:00" className={inputClass} />
          </label>
          <Field label="Qeyd" name="note" />
        </div>
      </ActionForm>
    </div>
  );
}
