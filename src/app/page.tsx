/**
 * / – How the app opens: animated logo and "Get started" → /language → /login.
 * Someone already signed in, or using the app without an account, sees the logo and then their work,
 * also with no network.
 */

"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { WelcomeScreen } from "@/components/WelcomeScreen";
import { useAppLang } from "@/lib/i18n";
import { hasLocalAccess } from "@/lib/localAccess";
import { registerServiceWorker } from "@/lib/pwa";
import { lockReason } from "@/lib/sessionLock";
import { useSync } from "@/lib/sync/manager";
import { welcomeCopy } from "@/lib/welcomeCopy";

/** A slow or missing network must never hold the first screen. */
const AUTH_WAIT_MS = 900;

export default function OpeningPage() {
  const router = useRouter();
  const sync = useSync();
  const [lang] = useAppLang();
  const [returning, setReturning] = useState<boolean | null>(null);
  const [family, setFamily] = useState(false);

  useEffect(() => {
    registerServiceWorker();
    router.prefetch("/language");
    if (hasLocalAccess()) {
      setReturning(true);
      return;
    }
    if (localStorage.getItem("asha.role") === "citizen") {
      setFamily(true);
      setReturning(true);
      return;
    }
    const timer = window.setTimeout(() => setReturning((r) => r ?? false), AUTH_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [router]);

  useEffect(() => {
    if (sync.user) {
      setFamily(false);
      setReturning(true);
    }
    else if (sync.authKnown) setReturning((r) => r ?? false);
  }, [sync.user, sync.authKnown]);

  return (
    <WelcomeScreen
      returning={returning}
      lang={lang}
      greeting={welcomeCopy(lang).welcomeBack}
      onStart={() => (returning ? router.replace(family ? "/citizen" : "/dashboard") : router.push(sync.configured && lockReason() ? "/login" : "/language"))}
    />
  );
}
