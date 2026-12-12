/**
 * Root launch route (/) – Animated Splash Screen -> Welcome/Login (/login) or Dashboard (/dashboard).
 *
 * - Plays the branded ASHA Saathi splash animation once per browser session.
 * - Returning authenticated users (with a valid local/Supabase session) go straight to /dashboard,
 *   even when offline.
 * - Unauthenticated users go to /login.
 */

"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SplashScreen } from "@/components/SplashScreen";
import { registerServiceWorker } from "@/lib/pwa";
import { useSync } from "@/lib/sync/manager";

export default function RootLaunchPage() {
  const router = useRouter();
  const sync = useSync();
  const [splashDone, setSplashDone] = useState<boolean>(false);

  useEffect(() => {
    registerServiceWorker();
    try {
      if (sessionStorage.getItem("asha.splash.shown") === "1") {
        setSplashDone(true);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!splashDone) return;
    let hasLocalAccess = false;
    try {
      hasLocalAccess = localStorage.getItem("asha.local_access") === "1";
    } catch {
      // ignore
    }
    const target = sync.user || hasLocalAccess ? "/dashboard" : "/login";
    if (sync.authKnown || hasLocalAccess) {
      router.replace(target);
      return;
    }
    // Never get stuck if authKnown is slow (e.g. offline/init delay)
    const fallback = window.setTimeout(() => {
      router.replace(sync.user ? "/dashboard" : "/login");
    }, 600);
    return () => window.clearTimeout(fallback);
  }, [splashDone, sync.authKnown, sync.user, router]);

  return <SplashScreen onComplete={() => setSplashDone(true)} />;
}
