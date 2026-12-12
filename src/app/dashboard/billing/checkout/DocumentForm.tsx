"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Card, Field } from "@/components/ui";
import { saveDocument } from "../actions";

export function DocumentForm() {
  const [foreign, setForeign] = useState(false);
  return (
    <div className="mx-auto w-full max-w-md">
      <Card title="Ödənişdən əvvəl bir addım">
        <p className="mb-4 text-sm text-gray-600">Ödənişli tarif üçün şəxsiyyət sənədinizin nömrəsi lazımdır. O, ictimai səhifədə göstərilmir.</p>
        <ActionForm action={saveDocument} submitLabel="Davam et">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="citizenship" value="FOREIGN" checked={foreign} onChange={(e) => setForeign(e.target.checked)} />
            Xarici vətəndaşam
          </label>
          <Field label={foreign ? "Pasport nömrəsi" : "FİN kod"} name="document" required autoComplete="off" />
        </ActionForm>
      </Card>
    </div>
  );
}
