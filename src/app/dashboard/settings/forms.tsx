"use client";

import { useActionState, useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Field, secondaryButtonClass } from "@/components/ui";
import { changeEmail, changePassword, deleteAccount, setAutoDelete, setCatalogVisibility, signOutOtherDevices, updatePaymentSettings } from "./actions";
import { SelectInput } from "@/components/Select";

export function EmailForm({ email }: { email: string }) {
  return (
    <ActionForm action={changeEmail} submitLabel="E-poçtu dəyiş" successMessage="E-poçt dəyişdirildi">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Yeni e-poçt" name="email" type="email" defaultValue={email} required autoComplete="email" />
        <Field label="Təsdiq üçün şifrə" name="password" type="password" required autoComplete="current-password" />
      </div>
    </ActionForm>
  );
}

export function PasswordForm() {
  return (
    <ActionForm action={changePassword} submitLabel="Şifrəni dəyiş" successMessage="Şifrə dəyişdirildi" resetOnSuccess>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Hazırkı şifrə" name="current" type="password" required autoComplete="current-password" />
        <Field label="Yeni şifrə" name="next" type="password" required minLength={8} autoComplete="new-password" />
        <Field label="Yeni şifrə (təkrar)" name="confirm" type="password" required minLength={8} autoComplete="new-password" />
      </div>
    </ActionForm>
  );
}

export function PaymentForm({ values }: { values: Record<"invoicePrefix" | "accountName" | "bankName" | "cardNumber" | "iban" | "paymentLink", string> }) {
  return (
    <ActionForm action={updatePaymentSettings} submitLabel="Yadda saxla" successMessage="Yadda saxlanıldı">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Faktura prefiksi" name="invoicePrefix" defaultValue={values.invoicePrefix} required hint="Məs. AYG → AYG-2026-0001" />
        <Field label="Alıcının adı" name="accountName" defaultValue={values.accountName} placeholder="Ad Soyad" />
        <Field label="Bank" name="bankName" defaultValue={values.bankName} placeholder="Kapital Bank" />
        <Field label="Kart nömrəsi" name="cardNumber" defaultValue={values.cardNumber} inputMode="numeric" placeholder="0000 0000 0000 0000" />
        <div className="sm:col-span-2">
          <Field label="IBAN" name="iban" defaultValue={values.iban} placeholder="AZ00 XXXX 0000 0000 0000 0000 0000" />
        </div>
        <div className="sm:col-span-2">
          <Field
            label="Ödəniş linki"
            name="paymentLink"
            type="url"
            defaultValue={values.paymentLink}
            placeholder="https://..."
            hint="Payriff, m10 və ya bankınızın ödəniş linki. Fakturada düymə və QR kimi görünür, pul birbaşa sizə gedir."
          />
        </div>
      </div>
    </ActionForm>
  );
}

/**
 * Kataloq açarı sətrin özündədir (SettingsList-də); burada yalnız onun izahı qalır,
 * çünki satıcı nəyin dəyişdiyini bilməlidir.
 */
export function CatalogHint({ featured }: { featured: boolean }) {
  return (
    <p className="border-t border-gray-100 px-4 pb-3.5 pt-3 pl-[3.75rem] text-sm text-gray-500">
      Aktiv xidmətləriniz karvan.az/xidmetler səhifəsində axtarışda çıxır, müştəri sizi bio linkiniz olmadan da tapır.
      {featured ? " Pro Max planında xidmətləriniz yuxarıda “Seçilmiş” nişanı ilə göstərilir." : ""}
    </p>
  );
}

export function AutoDeleteForm({ enabled, days, lastSeen, options }: { enabled: boolean; days: number; lastSeen: string | null; options: number[] }) {
  const [on, setOn] = useState(enabled);
  return (
    <ActionForm action={setAutoDelete} submitLabel="Yadda saxla" successMessage="Yadda saxlanıldı">
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" name="autoDelete" checked={on} onChange={(e) => setOn(e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--brand)]" />
        <span>
          <span className="block text-sm font-medium text-gray-800">Uzun müddət giriş olmasa, hesabı sil</span>
          <span className="block text-sm text-gray-500">
            Seçilən müddət ərzində hesabınıza daxil olmasanız, hesab və bütün məlumatlar silinir. Silinmədən 14 gün əvvəl
            e-poçtunuza xəbərdarlıq gedir; hesaba daxil olmaq sayğacı sıfırlayır.
          </span>
        </span>
      </label>

      <label className="block max-w-xs">
        <span className="mb-1 block text-xs font-medium text-gray-600">Passivlik müddəti</span>
        <SelectInput
          name="days"
          defaultValue={String(days)}
          disabled={!on}
          ariaLabel="Passivlik müddəti"
          options={options.map((d) => ({ value: String(d), label: `${d} gün` }))}
        />
      </label>

      {lastSeen && <p className="text-xs text-gray-500">Son girişiniz: {lastSeen}</p>}
    </ActionForm>
  );
}

export function SessionsButton({ count }: { count: number }) {
  const [state, action, pending] = useActionState(signOutOtherDevices, undefined);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-gray-600">
        {count === 1 ? "Yalnız bu cihazda daxil olmusunuz." : `${count} cihazda daxil olmusunuz (bu cihaz daxil).`}
      </p>
      {state?.ok ? (
        <span className="text-sm text-green-700">Digər cihazlardan çıxış edildi</span>
      ) : (
        <form action={action}>
          <button disabled={pending || count < 2} className={secondaryButtonClass}>
            Digər cihazlardan çıx
          </button>
        </form>
      )}
    </div>
  );
}

export function DangerZone({ username }: { username: string }) {
  return (
    <ActionForm action={deleteAccount} submitLabel="Hesabı birdəfəlik sil">
      <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
        Səhifəniz, xidmətlər, fakturalar və şəkillər geri qaytarılmadan silinəcək. Təsdiq üçün istifadəçi adınızı (<b>{username}</b>) və şifrənizi yazın.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="İstifadəçi adı" name="confirmUsername" required autoComplete="off" />
        <Field label="Şifrə" name="password" type="password" required autoComplete="current-password" />
      </div>
    </ActionForm>
  );
}
