"use client";

import { useTr, T } from "@/i18n/admin/client";
import { PhoneInput } from "@/components/PhoneInput";
import { useActionState, useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { inputClass } from "@/components/ui";

const danger = "inline-flex items-center justify-center rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60";
const dark = "inline-flex items-center justify-center rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-60";
import { blockUser, deleteUser, setPlan, setUserPassword, updateUser } from "../../actions";
import { SelectInput } from "@/components/Select";

export function PlanForm({ userId, plan }: { userId: string; plan: string }) {
  const tr = useTr();
  return (
    <ActionForm action={setPlan} submitLabel={tr("Planı dəyiş")} successMessage={tr("Plan dəyişdirildi")} className="flex flex-col gap-3" buttonClassName={dark}>
      <input type="hidden" name="userId" value={userId} />
      <SelectInput
        name="plan"
        defaultValue={plan}
        ariaLabel={tr("Plan")}
        options={[
          { value: "FREE", label: "Pulsuz" },
          { value: "PRO", label: "Pro · 9,99 AZN" },
          { value: "PRO_MAX", label: "Pro Max · 29,99 AZN" },
        ]}
      />
    </ActionForm>
  );
}

export function BlockForm({ userId }: { userId: string }) {
  const tr = useTr();
  return (
    <ActionForm action={blockUser} submitLabel={tr("Hesabı blokla")} className="flex flex-col gap-3" buttonClassName={danger}>
      <input type="hidden" name="userId" value={userId} />
      <textarea name="reason" required minLength={3} maxLength={300} rows={2} placeholder={tr("Səbəb (məs. saxta elanlar, şikayətlər)")} className={inputClass} />
      <p className="text-xs text-gray-500"><T>Hesab dərhal çıxış edir, səhifəsi və xidmətləri gizlənir. Sonradan bərpa etmək olar.</T></p>
    </ActionForm>
  );
}

export function DeleteForm({ userId, email }: { userId: string; email: string }) {
  const tr = useTr();
  return (
    <ActionForm action={deleteUser} submitLabel={tr("Birdəfəlik sil")} className="flex flex-col gap-3" buttonClassName={danger}>
      <input type="hidden" name="userId" value={userId} />
      <input name="confirm" required placeholder={email} autoComplete="off" className={inputClass} aria-label={tr("Təsdiq üçün e-poçt")} />
      <p className="text-xs text-gray-500"><T>Profil, xidmətlər, sifarişlər və fakturalar silinir. Geri qaytarmaq olmur. Təsdiq üçün e-poçtu yazın.</T></p>
    </ActionForm>
  );
}

type EditValues = Record<"firstName" | "lastName" | "email" | "phone" | "username" | "displayName" | "profession" | "city", string>;

export function EditForm({ userId, values, hasProfile }: { userId: string; values: EditValues; hasProfile: boolean }) {
  const tr = useTr();
  const field = (name: keyof EditValues, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-gray-600">{label}</span>
      <input name={name} defaultValue={values[name]} className={inputClass} {...props} />
    </label>
  );
  return (
    <ActionForm action={updateUser} submitLabel={tr("Yadda saxla")} successMessage={tr("Məlumatlar yeniləndi")} className="flex flex-col gap-3" buttonClassName={dark}>
      <input type="hidden" name="userId" value={userId} />
      <div className="grid gap-3 sm:grid-cols-2">
        {field("firstName", "Ad")}
        {field("lastName", "Soyad")}
        {field("email", tr("E-poçt"), { type: "email", required: true })}
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-600"><T>Telefon</T></span>
          <PhoneInput name="phone" defaultValue={values.phone} />
        </label>
        {hasProfile && field("username", tr("Səhifə ünvanı"), { required: true, pattern: "^[a-z0-9_.]{3,30}$" })}
        {hasProfile && field("displayName", tr("Səhifədə görünən ad"), { required: true })}
        {hasProfile && field("profession", tr("Peşə"))}
        {hasProfile && field("city", tr("Şəhər"))}
      </div>
      <p className="text-xs text-gray-500"><T>Dəyişikliklər jurnalda köhnə və yeni dəyərlə qeyd olunur.</T></p>
    </ActionForm>
  );
}

export function PasswordAdminForm({ userId }: { userId: string }) {
  const tr = useTr();
  const [state, action, pending] = useActionState(setUserPassword, undefined);
  const [copied, setCopied] = useState(false);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="userId" value={userId} />
      <input name="password" type="text" minLength={8} autoComplete="off" placeholder={tr("Yeni şifrə (ən azı 8 simvol)")} className={inputClass} aria-label={tr("Yeni şifrə")} />
      <div className="flex flex-wrap gap-2">
        <button disabled={pending} className={dark}><T>Şifrəni təyin et</T></button>
        <button disabled={pending} name="generate" value="1" formNoValidate className="inline-flex items-center justify-center rounded-md border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50"><T>Müvəqqəti şifrə yarat</T></button>
      </div>
      {state?.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      {state?.ok && !state.temp && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700"><T>Şifrə dəyişdirildi, istifadəçi bütün cihazlardan çıxarıldı.</T></p>}
      {state?.temp && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-medium"><T>Müvəqqəti şifrə (yalnız indi görünür):</T></p>
          <div className="mt-2 flex items-center gap-2">
            <code className="rounded bg-white px-2 py-1 tabular-nums text-base">{state.temp}</code>
            <button type="button" onClick={() => { navigator.clipboard.writeText(state.temp!); setCopied(true); }} className="text-xs font-medium underline">
              {copied ? tr("Kopyalandı") : "Kopyala"}
            </button>
          </div>
          <p className="mt-2 text-xs"><T>İstifadəçiyə təhlükəsiz kanalla çatdırın və girişdən sonra Parametrlərdə dəyişməsini xahiş edin.</T></p>
        </div>
      )}
      <p className="text-xs text-gray-500"><T>Şifrələr şifrələnmiş (hash) saxlanılır: köhnə şifrəni heç kim, admin də görə bilməz. Ona görə yalnız yenisi təyin edilir.</T></p>
    </form>
  );
}
