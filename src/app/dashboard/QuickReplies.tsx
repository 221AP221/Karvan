"use client";

import { useState } from "react";
import { Card, secondaryButtonClass } from "@/components/ui";

export function QuickReplies({ title, copy, copied, items }: { title: string; copy: string; copied: string; items: { label: string; text: string }[] }) {
  const [done, setDone] = useState("");
  return (
    <Card title={title}>
      <ul className="grid gap-3 md:grid-cols-3">
        {items.map((item) => (
          <li key={item.label} className="flex flex-col gap-2 rounded-xl bg-gray-50 p-3">
            <p className="text-sm font-medium">{item.label}</p>
            <p className="line-clamp-4 flex-1 whitespace-pre-line break-words text-xs text-gray-600">{item.text}</p>
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={async () => {
                await navigator.clipboard.writeText(item.text);
                setDone(item.label);
                setTimeout(() => setDone(""), 2000);
              }}
            >
              {done === item.label ? copied : copy}
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
