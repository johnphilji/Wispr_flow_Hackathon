/**
 * BackupPanel – one-tap backup (download or share to WhatsApp/Drive) and validated restore.
 */

"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, RotateCcw, Share2, Upload } from "lucide-react";
import {
  backupFileName,
  createBackup,
  getBackupStatus,
  getLastBackupAt,
  markBackupDone,
  parseBackup,
  previewMerge,
  restoreBackup,
  serializeBackup,
  type AshaBackup,
} from "@/lib/backup";
import { listRecords } from "@/lib/storage";
import { countAddedDemoVisits, resetDemoData } from "@/lib/demo-seed";
import { clearVisitSession } from "@/lib/visitSession";
import { formatDisplayDate, toLocalISO } from "@/lib/dates";
import { isLinkedToCloud } from "@/lib/sync/manager";
import { getTranslations, useAppLang } from "@/lib/i18n";

type RestoreMode = "merge" | "replace";

interface PendingRestore {
  backup: AshaBackup;
  skipped: number;
  effect: { added: number; updated: number };
}

type Counts = AshaBackup["counts"];

/** Households, visits and follow-ups, for this device or for a chosen file. */
function CountsGrid({ title, counts }: { title: string; counts: Counts }) {
  const [lang] = useAppLang();
  const k = getTranslations(lang).finale.bak;
  return (
    <div>
      <p className="text-[13px] font-semibold text-ink-soft mb-1.5">{title}</p>
      <dl className="grid grid-cols-3 gap-2">
        {(
          [
            [k.households, counts.households],
            [k.visits, counts.records],
            [k.followups, counts.followups],
          ] as const
        ).map(([label, n]) => (
          <div key={label} className="rounded-xl bg-bg-deep p-2.5 min-w-0 flex flex-col-reverse">
            <dt className="text-[12px] text-ink-soft break-words">{label}</dt>
            <dd className="text-[20px] font-bold text-ink">{n}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function BackupPanel({ onRestored }: { onRestored?: () => void }) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const b = t.ops.backup;
  const k = t.finale.bak;
  const fileInput = useRef<HTMLInputElement>(null);

  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [unbacked, setUnbacked] = useState(0);
  const [counts, setCounts] = useState<Counts>({ records: 0, households: 0, followups: 0 });
  const [replaceConfirmed, setReplaceConfirmed] = useState(false);
  const [demoAsk, setDemoAsk] = useState<number | null>(null);
  const [demoMessage, setDemoMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [canShareFiles, setCanShareFiles] = useState(false);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [pending, setPending] = useState<PendingRestore | null>(null);
  const [mode, setMode] = useState<RestoreMode>("merge");
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const [linked, setLinked] = useState(false);

  function refreshStatus() {
    const last = getLastBackupAt();
    setLastBackupAt(last);
    setUnbacked(getBackupStatus(listRecords(), last).unbackedCount);
    setCounts(createBackup().counts);
  }

  useEffect(() => {
    refreshStatus();
    void isLinkedToCloud().then(setLinked);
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
    setReplaceConfirmed(false);
    setPending({
      backup: result.backup,
      skipped: result.skipped,
      effect: previewMerge(result.backup),
    });
  }

  async function handleDemoReset() {
    setDemoAsk(null);
    try {
      await resetDemoData();
      clearVisitSession();
      setDemoMessage({ kind: "ok", text: k.demoDone });
      refreshStatus();
      onRestored?.();
    } catch {
      setDemoMessage({ kind: "error", text: k.demoFailed });
    }
  }

  async function handleRestore() {
    if (!pending || (mode === "replace" && !replaceConfirmed)) return;
    try {
      const summary = await restoreBackup(pending.backup, mode);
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

        <CountsGrid title={k.onDevice} counts={counts} />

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
              {k.valid}
              {!Number.isNaN(Date.parse(pending.backup.exported_at)) && (
                <span className="font-normal text-ink-soft">
                  {" · "}
                  {k.fileDate(formatDisplayDate(toLocalISO(new Date(pending.backup.exported_at))))}
                </span>
              )}
            </p>
            <CountsGrid title={k.inFile} counts={pending.backup.counts} />
            {pending.skipped > 0 && (
              <p className="text-[13px] text-[var(--amber-dk)] font-medium">{b.skippedLine(pending.skipped)}</p>
            )}
            <fieldset className="space-y-2">
              {(linked ? (["merge"] as const) : (["merge", "replace"] as const)).map((m) => (
                <label key={m} className="flex items-start gap-2.5 text-[14px] text-ink cursor-pointer">
                  <input
                    type="radio"
                    name="restore-mode"
                    value={m}
                    checked={mode === m}
                    onChange={() => {
                      setMode(m);
                      setReplaceConfirmed(false);
                    }}
                    className="mt-1"
                  />
                  <span>{m === "merge" ? b.modeMerge : b.modeReplace}</span>
                </label>
              ))}
              {linked && <p className="text-[13px] text-ink-soft">{t.off.sync.replaceBlocked}</p>}
            </fieldset>
            {mode === "merge" ? (
              <p className="text-[13px] text-ink-soft">
                {k.mergeEffect(pending.effect.added, pending.effect.updated)}
              </p>
            ) : (
              <div className="rounded-lg bg-[var(--red-soft)] text-[var(--red-dk)] text-[13px] font-semibold p-2.5 space-y-1">
                <p>{b.replaceWarning}</p>
                <label className="flex items-center gap-2.5 min-h-[44px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={replaceConfirmed}
                    onChange={(e) => setReplaceConfirmed(e.target.checked)}
                  />
                  <span>{k.confirmReplace}</span>
                </label>
              </div>
            )}
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={handleRestore}
                disabled={mode === "replace" && !replaceConfirmed}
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

      <section className="card p-4 sm:p-5 space-y-3">
        <h2 className="font-bold text-[17px] text-ink">{k.demoTitle}</h2>
        <p className="text-[14px] text-ink-soft">{k.demoIntro}</p>
        {demoAsk === null ? (
          <button
            type="button"
            onClick={() => {
              setDemoMessage(null);
              setDemoAsk(countAddedDemoVisits());
            }}
            className="btn-secondary gap-2 w-full sm:w-auto"
          >
            <RotateCcw size={17} aria-hidden="true" />
            <span>{k.demoBtn}</span>
          </button>
        ) : (
          <div className="rounded-xl bg-[var(--red-soft)] text-[var(--red-dk)] p-3 space-y-2.5">
            <p className="text-[14px] font-semibold">{k.demoConfirm(demoAsk)}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleDemoReset} className="btn-danger">
                {k.demoYes}
              </button>
              <button type="button" onClick={() => setDemoAsk(null)} className="btn-secondary">
                {b.cancelBtn}
              </button>
            </div>
          </div>
        )}
        {demoMessage && (
          <p
            role="status"
            className={`rounded-xl p-3 text-[14px] font-semibold ${
              demoMessage.kind === "ok"
                ? "bg-[var(--green-soft)] text-[var(--green-dk)]"
                : "bg-[var(--red-soft)] text-[var(--red-dk)]"
            }`}
          >
            {demoMessage.text}
          </p>
        )}
      </section>
    </div>
  );
}
