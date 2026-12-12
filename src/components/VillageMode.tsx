/** VillageMode – the offline switch beside the microphone, saying only what it really does. */

"use client";

import React from "react";
import Link from "next/link";
import { CloudOff } from "lucide-react";
import { safetyCopy } from "@/lib/clinical/copy";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { useSync } from "@/lib/sync/manager";
import { setVillageMode, useVillageMode } from "@/lib/villageMode";
import { useProvider } from "@/lib/voice/providers";

export function VillageMode() {
  const [lang] = useAppLang();
  const c = safetyCopy(lang);
  const on = useVillageMode();
  const { provider } = useProvider(lang);
  const sync = useSync();
  return (
    <section className="card p-3.5 space-y-2 min-w-0" data-village={on ? "on" : "off"}>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => setVillageMode(!on)}
        className="w-full flex items-center gap-3 min-h-[48px] text-left"
      >
        <CloudOff size={20} className={`shrink-0 ${on ? "text-[var(--accent-text)]" : "text-ink-soft"}`} aria-hidden="true" />
        <span className="flex-1 min-w-0">
          <span className="block font-bold text-[15px] text-ink">{on ? c.villageOn : c.villageOff}</span>
          <span className="block text-[12.5px] text-ink-soft">{c.villageHint}</span>
        </span>
        <span aria-hidden="true" className={`shrink-0 w-12 h-7 rounded-full border border-line p-0.5 transition-colors ${on ? "bg-[var(--accent)]" : "bg-bg-deep"}`}>
          <span className={`block w-[22px] h-[22px] rounded-full bg-[var(--text-primary)] transition-transform ${on ? "translate-x-5" : ""}`} />
        </span>
      </button>
      {on && provider === "manual" && (
        <p className="text-[13px] text-[var(--amber-dk)]">
          {c.villageNoModel}{" "}
          <Link href="/voice-test" className="underline font-semibold">{c.villageGet}</Link>
        </p>
      )}
      {on && sync.configured && sync.user && sync.pending > 0 && (
        <p className="text-[13px] text-ink-soft" role="status">{getTranslations(lang).off.sync.waiting(sync.pending)}</p>
      )}
    </section>
  );
}
