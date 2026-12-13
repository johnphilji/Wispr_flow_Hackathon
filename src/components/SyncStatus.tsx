/**
 * SyncStatus – where the worker's data is right now, in plain words.
 * `SyncStatusLine`: the whole phone. `RecordSyncBadge`: one visit. `SyncAttention`: needs a decision.
 */

"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, CloudOff, RefreshCw, Smartphone } from "lucide-react";
import { syncStatusOf } from "@/lib/db/localStore";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { useOnlineStatus } from "@/lib/pwa";
import { recordState } from "@/lib/sync/integrations";
import { useSync } from "@/lib/sync/manager";
import { ui, type UiWord } from "@/lib/uiWords";

export function SyncStatusLine() {
  const [lang] = useAppLang();
  const s = getTranslations(lang).off.sync;
  const sync = useSync();
  const online = useOnlineStatus();

  let text = s.savedHere;
  let Icon = Smartphone;
  if (sync.conflicts.length > 0) [text, Icon] = [s.conflict(sync.conflicts.length), AlertTriangle];
  else if (sync.failed > 0) [text, Icon] = [s.failedCount(sync.failed), AlertTriangle];
  else if (!sync.configured || !sync.user) text = s.savedHere;
  else if (sync.running) [text, Icon] = [s.syncing, RefreshCw];
  else if (sync.pending > 0 && !online) [text, Icon] = [s.waiting(sync.pending), CloudOff];
  else if (sync.pending > 0) [text, Icon] = [s.failed, RefreshCw];
  else if (sync.lastSyncAt) [text, Icon] = [s.synced, CheckCircle2];

  return (
    <Link
      href="/data"
      className="inline-flex items-center gap-2 min-h-[44px] max-w-full text-[13px] font-semibold text-ink-soft no-print"
    >
      <Icon size={16} className="shrink-0" aria-hidden="true" />
      <span role="status" className="min-w-0 underline underline-offset-4">
        {text}
      </span>
    </Link>
  );
}

export function RecordSyncBadge({ recordId }: { recordId: string }) {
  const [lang] = useAppLang();
  const s = getTranslations(lang).off.sync;
  const { configured, user, conflicts } = useSync(); // also re-renders after each sync
  const status = syncStatusOf("visit", recordId);

  let text = s.savedHere;
  if (status === "local_only") text = s.localOnly;
  else if (conflicts.some((c) => c.entity_id === recordId)) text = s.conflict(1);
  else if (status === "failed") text = s.failedCount(1);
  else {
    const where = recordState(status, configured && user !== null);
    if (where === "synced_to_asha_saathi") text = s.synced;
    else if (where === "pending_cloud_sync") text = `${s.savedHere} · ${s.pendingCount(1)}`;
  }
  return <span className="badge badge-grey whitespace-normal">{text}</span>;
}

/** Right after saving: that it is safe, and where it is now. Changes by itself once the cloud has it. */
export function savedWord(status: string | null | undefined, cloud: { user: boolean; online: boolean; trouble: boolean }): UiWord {
  if (status === "local_only") return "Saved on this phone. This is demo data, so it does not go to the cloud.";
  if (status === "synced") return "Saved on this phone and in the cloud.";
  if (!cloud.user) return "Saved on this phone. Log in to save it in the cloud too.";
  if (!cloud.online) return "Saved on this phone. It will go to the cloud by itself when the internet is back.";
  if (cloud.trouble || status === "failed" || status === "conflict") return "Saved on this phone, but not in the cloud yet. Open Backup to see why.";
  return "Saved on this phone. Sending to the cloud…";
}

export function SavedMessage({ recordId }: { recordId: string }) {
  const [lang] = useAppLang();
  const online = useOnlineStatus();
  const sync = useSync();
  const trouble = !sync.running && (sync.lastOutcome === "server" || sync.lastOutcome === "auth");
  return (
    <p role="status" className="text-[15px] font-medium text-ink">
      {ui(lang, savedWord(syncStatusOf("visit", recordId), { user: sync.configured && sync.user !== null, online, trouble }))}
    </p>
  );
}

/** Shown on every screen, because these will not solve themselves. */
export function SyncAttention() {
  const [lang] = useAppLang();
  const s = getTranslations(lang).off.sync;
  const { conflicts, failed } = useSync();
  if (conflicts.length === 0 && failed === 0) return null;
  return (
    <Link href="/data" className="offline-banner no-print" role="status">
      <AlertTriangle size={16} className="shrink-0 mt-[1px]" aria-hidden="true" />
      <span className="min-w-0 underline">
        {conflicts.length > 0 ? s.conflict(conflicts.length) : s.failedCount(failed)}
      </span>
    </Link>
  );
}
