/**
 * ConnectivityBanner – tells the worker plainly when the phone is offline (the app keeps
 * working; only live voice recognition needs internet) and briefly confirms reconnection.
 */

"use client";

import React, { useEffect, useRef, useState } from "react";
import { Wifi, WifiOff } from "lucide-react";
import { useOnlineStatus } from "@/lib/pwa";
import { getTranslations, useAppLang } from "@/lib/i18n";

export function ConnectivityBanner() {
  const online = useOnlineStatus();
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const wasOffline = useRef(false);
  const [showBack, setShowBack] = useState(false);

  useEffect(() => {
    if (!online) {
      wasOffline.current = true;
      setShowBack(false);
      return;
    }
    if (wasOffline.current) {
      wasOffline.current = false;
      setShowBack(true);
      const timer = window.setTimeout(() => setShowBack(false), 3000);
      return () => window.clearTimeout(timer);
    }
  }, [online]);

  if (!online) {
    return (
      <div role="status" aria-live="polite" className="offline-banner">
        <WifiOff size={16} className="shrink-0 mt-[1px]" aria-hidden="true" />
        <span className="min-w-0">{t.ops.offlineBanner}</span>
      </div>
    );
  }
  if (showBack) {
    return (
      <div role="status" aria-live="polite" className="online-banner">
        <Wifi size={16} className="shrink-0" aria-hidden="true" />
        <span className="min-w-0">{t.ops.backOnline}</span>
      </div>
    );
  }
  return null;
}
