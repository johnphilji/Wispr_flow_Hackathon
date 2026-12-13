/**
 * LocalDataProvider – opens the on-device database before any screen reads it. Until then a
 * placeholder is shown, never an empty register: "no households" must always be true when shown.
 */

"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { VoiceGuide } from "@/components/VoiceGuide";
import { WakeListener } from "@/components/WakeWord";
import { openLocalData } from "@/lib/localData";
import { subscribeWriteFailures } from "@/lib/db/localStore";
import { startSync } from "@/lib/sync/manager";
import { getTranslations, useAppLang } from "@/lib/i18n";

export function LocalDataProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [lang] = useAppLang();
  const c = getTranslations(lang).off.store;
  const [state, setState] = useState<"opening" | "open" | "failed">("opening");
  const [writeFailed, setWriteFailed] = useState(false);

  function open() {
    setState("opening");
    openLocalData()
      .then(() => {
        setState("open");
        startSync();
      })
      .catch(() => setState("failed"));
  }
  useEffect(open, []);
  useEffect(() => subscribeWriteFailures(() => setWriteFailed(true)), []);

  // The public landing page shows no household data.
  if (pathname === "/") return <>{children}</>;

  if (state === "failed") {
    return (
      <main className="page-content min-h-dvh flex flex-col items-center justify-center gap-4 text-center">
        <p role="alert" className="max-w-md text-[16px] font-semibold text-ink">
          {c.openFailed}
        </p>
        <button type="button" className="btn-accent" onClick={open}>
          {c.retry}
        </button>
      </main>
    );
  }
  if (state === "opening") {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6" aria-busy="true">
        <p role="status" className="text-[15px] text-ink-soft">
          {c.opening}
        </p>
      </div>
    );
  }
  return (
    <>
      {children}
      <VoiceGuide />
      <WakeListener />
      {writeFailed && (
        <div
          role="alert"
          className="fixed inset-x-3 top-3 z-[90] mx-auto max-w-lg card p-4 flex items-center justify-between gap-3 no-print"
        >
          <p className="text-[14px] font-semibold text-[var(--red-dk)] min-w-0">{c.writeFailed}</p>
          <button type="button" className="btn-secondary shrink-0" onClick={() => setWriteFailed(false)}>
            OK
          </button>
        </div>
      )}
    </>
  );
}
