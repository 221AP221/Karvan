"use client";

import { useState, useTransition } from "react";
import { Card, secondaryButtonClass } from "@/components/ui";
import type { ExtraWords } from "@/i18n/extra";
import { sendChannelTest } from "./actions";

export function TestSend({ channels, t }: { channels: ("EMAIL" | "PUSH" | "TELEGRAM")[]; t: ExtraWords }) {
  const LABEL = { EMAIL: t.email, PUSH: "Push", TELEGRAM: "Telegram" };
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  if (!channels.length) return null;
  return (
    <Card title={t.testTitle}>
      <div className="flex flex-wrap items-center gap-2">
        {channels.map((c) => (
          <button
            key={c}
            type="button"
            disabled={pending}
            className={secondaryButtonClass}
            onClick={() => start(async () => setMessage((await sendChannelTest(c)).ok ? `${LABEL[c]}: ${t.sent}` : `${LABEL[c]}: ${t.notSent}`))}
          >
            {LABEL[c]}
          </button>
        ))}
        <span role="status" className="text-sm text-gray-600">
          {message}
        </span>
      </div>
    </Card>
  );
}
