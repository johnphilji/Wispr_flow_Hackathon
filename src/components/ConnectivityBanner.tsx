/**
 * ConnectivityBanner – tells the worker plainly when the phone is offline (the app keeps
 * working; only live voice recognition needs internet) and briefly confirms reconnection.
 */

"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wifi, WifiOff } from "lucide-react";
import { idCopy } from "@/lib/idCopy";
import { eraseOldPhotos, membersToCheck } from "@/lib/idScans";
import { useLocalData } from "@/lib/localData";
import { useVillageMode } from "@/lib/villageMode";
import { useOnlineStatus } from "@/lib/pwa";
import { getTranslations, useAppLang } from "@/lib/i18n";

export function ConnectivityBanner() {
  const online = useOnlineStatus();
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const wasOffline = useRef(false);
  const [showBack, setShowBack] = useState(false);
  const pathname = usePathname() ?? "";
  const village = useVillageMode();
  const [names, setNames] = useState(0);
  const [returned, setReturned] = useState(false); // stays until she opens the list
  useLocalData(() => setNames(membersToCheck().length));
  useEffect(() => {
    if (online) void eraseOldPhotos().catch(() => {});
  }, [online]);

  useEffect(() => {
    if (!online) {
      wasOffline.current = true;
      setShowBack(false);
      return;
    }
    if (wasOffline.current) {
      wasOffline.current = false;
      setShowBack(true);
      setReturned(true);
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
  // Never over a visit she is dictating.
  if (names > 0 && !village && (returned || pathname === "/dashboard") && !/^\/(?:visit|record|verify-queue)/.test(pathname)) {
    const c = idCopy(lang);
    return (
      <Link href="/verify-queue" role="status" className="online-banner !min-h-[48px] !text-[14.5px]">
        <Wifi size={17} className="shrink-0" aria-hidden="true" />
        <span className="flex-1 min-w-0">{c.banner(names)}</span>
        <span className="underline shrink-0">{c.open}</span>
      </Link>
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
