/**
 * BackupPanel – one-tap backup (download or share to WhatsApp/Drive) and validated restore.
 */

"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, Share2, Upload } from "lucide-react";
import {
  backupFileName,
  createBackup,
  getBackupStatus,
  getLastBackupAt,
  markBackupDone,
  parseBackup,
  restoreBackup,
  serializeBackup,
  type AshaBackup,
} from "@/lib/backup";
import { listRecords } from "@/lib/storage";
import { formatDisplayDate, toLocalISO } from "@/lib/dates";
import { getTranslations, useAppLang } from "@/lib/i18n";

type RestoreMode = "merge" | "replace";

interface PendingRestore {
  backup: AshaBackup;
  skipped: number;
}

export function BackupPanel({ onRestored }: { onRestored?: () => void }) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const b = t.ops.backup;
  const fileInput = useRef<HTMLInputElement>(null);

  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [unbacked, setUnbacked] = useState(0);
  const [canShareFiles, setCanShareFiles] = useState(false);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [pending, setPending] = useState<PendingRestore | null>(null);
  const [mode, setMode] = useState<RestoreMode>("merge");
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  function refreshStatus() {
    const last = getLastBackupAt();
    setLastBackupAt(last);
    setUnbacked(getBackupStatus(listRecords(), last).unbackedCount);
  }

  useEffect(() => {
    refreshStatus();
    try {
      const probe = new File(["{}"], "probe.json", { type: "application/json" });
      setCanShareFiles(
        typeof navigator.canShare === "function" && navigator.canShare({ files: [probe] })
      );
    } catch {
      setCanShareFiles(false);
    }
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
  }, []);

  function makeFile(): File {
    const now = new Date();
    return new File([serializeBackup(createBackup(now))], backupFileName(now), {
      type: "application/json",
    });
  }

  function handleDownload() {
    const file = makeFile();
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    markBackupDone();
    refreshStatus();
  }

  async function handleShare() {
    const file = makeFile();
    try {
      await navigator.share({ files: [file], title: file.name });
      markBackupDone();
      refreshStatus();
    } catch {
      // User cancelled the share sheet – nothing was backed up, so don't mark it done.
    }
  }

  async function handleFileChosen(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    setMessage(null);
    setPending(null);
    if (!file) return;
    const result = parseBackup(await file.text());
    if (!result.ok) {
      const text =
        result.error === "invalid_json"
          ? b.errInvalidJson
          : result.error === "newer_version"
          ? b.errNewerVersion
          : b.errWrongFormat;
      setMessage({ kind: "error", text });
      return;
    }
    setMode("merge");
    setPending({ backup: result.backup, skipped: result.skipped });
  }

  function handleRestore() {
    if (!pending) return;
    try {
      const summary = restoreBackup(pending.backup, mode);
      setMessage({
        kind: "ok",
        text: b.restoredLine(
          summary.records.total,
          summary.households.total,
          summary.followups.total
        ),
      });
      setPending(null);
      refreshStatus();
      onRestored?.();
    } catch {
      setMessage({ kind: "error", text: b.errWrite });
    }
  }

  return (
    <div className="space-y-5">
      <section className="card p-4 sm:p-5 space-y-3">
        <h2 className="font-bold text-[17px] text-ink">{b.title}</h2>
        <p className="text-[14px] text-ink-soft leading-relaxed">{b.intro}</p>

        <div className="rounded-xl bg-bg-deep p-3 text-[14px] space-y-1">
          <p className="font-semibold text-ink">
            {lastBackupAt
              ? b.lastBackup(formatDisplayDate(toLocalISO(new Date(lastBackupAt))))
              : b.neverBackedUp}
          </p>
          {unbacked > 0 && <p className="text-[var(--amber-dk)] font-medium">{b.unbacked(unbacked)}</p>}
          {persisted !== null && (
            <p className="text-[12px] text-ink-soft">
              {persisted ? b.storageProtected : b.storageNotProtected}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          {canShareFiles && (
            <button type="button" onClick={handleShare} className="btn-primary gap-2 w-full sm:w-auto">
              <Share2 size={17} aria-hidden="true" />
              <span>{b.shareBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownload}
            className={`${canShareFiles ? "btn-secondary" : "btn-primary"} gap-2 w-full sm:w-auto`}
          >
            <Download size={17} aria-hidden="true" />
            <span>{b.downloadBtn}</span>
          </button>
        </div>
      </section>

      <section className="card p-4 sm:p-5 space-y-3">
        <h2 className="font-bold text-[17px] text-ink">{b.restoreTitle}</h2>
        <p className="text-[14px] text-ink-soft">{b.restoreHint}</p>

        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          aria-label={b.chooseFileBtn}
          onChange={handleFileChosen}
        />
        {!pending && (
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="btn-secondary gap-2 w-full sm:w-auto"
          >
            <Upload size={17} aria-hidden="true" />
            <span>{b.chooseFileBtn}</span>
          </button>
        )}

        {pending && (
          <div className="rounded-xl border border-line p-3.5 space-y-3">
            <p className="font-semibold text-[14px] text-ink">
              {b.previewLine(
                pending.backup.counts.records,
                pending.backup.counts.households,
                pending.backup.counts.followups
              )}
            </p>
            {pending.skipped > 0 && (
              <p className="text-[13px] text-[var(--amber-dk)] font-medium">{b.skippedLine(pending.skipped)}</p>
            )}
            <fieldset className="space-y-2">
              {(["merge", "replace"] as const).map((m) => (
                <label key={m} className="flex items-start gap-2.5 text-[14px] text-ink cursor-pointer">
                  <input
                    type="radio"
                    name="restore-mode"
                    value={m}
                    checked={mode === m}
                    onChange={() => setMode(m)}
                    className="mt-1"
                  />
                  <span>{m === "merge" ? b.modeMerge : b.modeReplace}</span>
                </label>
              ))}
            </fieldset>
            {mode === "replace" && (
              <p className="rounded-lg bg-[var(--red-soft)] text-[var(--red-dk)] text-[13px] font-semibold p-2.5">
                {b.replaceWarning}
              </p>
            )}
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={handleRestore}
                className={`${mode === "replace" ? "btn-danger" : "btn-primary"} w-full sm:w-auto`}
              >
                {b.restoreBtn}
              </button>
              <button
                type="button"
                onClick={() => setPending(null)}
                className="btn-secondary w-full sm:w-auto"
              >
                {b.cancelBtn}
              </button>
            </div>
          </div>
        )}

        {message && (
          <p
            role="status"
            className={`rounded-xl p-3 text-[14px] font-semibold ${
              message.kind === "ok"
                ? "bg-[var(--green-soft)] text-[var(--green-dk)]"
                : "bg-[var(--red-soft)] text-[var(--red-dk)]"
            }`}
          >
            {message.text}
          </p>
        )}
      </section>
    </div>
  );
}
