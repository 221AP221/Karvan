"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Card, Field } from "@/components/ui";
import type { ExtraWords } from "@/i18n/extra";
import { saveDocument } from "../actions";

export function DocumentForm({ t }: { t: ExtraWords }) {
  const [foreign, setForeign] = useState(false);
  return (
    <div className="mx-auto w-full max-w-md">
      <Card title={t.docTitle}>
        <p className="mb-4 text-sm text-gray-600">{t.docText}</p>
        <ActionForm action={saveDocument} submitLabel={t.proceed}>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="citizenship" value="FOREIGN" checked={foreign} onChange={(e) => setForeign(e.target.checked)} />
            {t.foreigner}
          </label>
          <Field label={foreign ? t.passport : t.fin} name="document" required autoComplete="off" />
        </ActionForm>
      </Card>
    </div>
  );
}
