/**
 * PrivacySheet – Honest privacy & limitations modal with "Delete all data" confirmation, localized.
 */

"use client";

import React, { useState } from "react";
import { BottomSheet, Button } from "@/components/ui";
import { useSync, wipeDevice } from "@/lib/sync/manager";
import { DEMO_SEEDED_KEY } from "@/lib/demo-seed";
import { clearVisitSession } from "@/lib/visitSession";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { forgetWorker } from "@/lib/worker";

interface PrivacySheetProps {
  open: boolean;
  onClose: () => void;
  onDataDeleted?: () => void;
}

export function PrivacySheet({ open, onClose, onDataDeleted }: PrivacySheetProps) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const sync = useSync();
  const unsent = sync.pending + sync.failed + sync.conflicts.length;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletedBanner, setDeletedBanner] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);

  async function handleDeleteAll() {
    setDeleteFailed(false);
    try {
      await wipeDevice();
      clearVisitSession();
      forgetWorker();
      localStorage.setItem(DEMO_SEEDED_KEY, "1");
    } catch {
      setDeleteFailed(true);
      return;
    }
    setConfirmDelete(false);
    setDeletedBanner(true);
    onDataDeleted?.();
  }

  return (
    <BottomSheet
      open={open}
      onClose={() => {
        setConfirmDelete(false);
        setDeletedBanner(false);
        onClose();
      }}
      title={t.privacy.title}
    >
      <div className="space-y-4">
        <ul className="space-y-2 text-[14px] list-disc list-inside text-ink">
          {t.home.privacyPoints.map((pt) => (
            <li key={pt}>{pt}</li>
          ))}
        </ul>

        {deletedBanner && (
          <div
            role="status"
            className="rounded-xl p-3 text-[14px] font-semibold bg-[var(--green-soft)] text-[var(--green-dk)]"
          >
            {t.privacy.deletedBanner}
          </div>
        )}

        <div className="border-t pt-4 space-y-3 border-line">
          {!confirmDelete ? (
            <div className="flex flex-col sm:flex-row gap-2.5">
              <Button
                variant="danger"
                fullWidth
                onClick={() => setConfirmDelete(true)}
              >
                {t.privacy.deleteAllBtn}
              </Button>
              <Button variant="secondary" fullWidth onClick={onClose}>
                {t.privacy.closeBtn}
              </Button>
            </div>
          ) : (
            <div className="rounded-xl p-4 space-y-3 bg-[var(--red-soft)] text-[var(--red-dk)]">
              <p className="text-[14px] font-semibold">
                {t.privacy.confirmPrompt}
              </p>
              {sync.configured && (
                <p className="text-[14px]">
                  {unsent > 0 ? `${t.off.wipe.unsynced(unsent)} ` : ""}
                  {t.off.wipe.cloudKept}
                </p>
              )}
              {deleteFailed && (
                <p role="alert" className="text-[14px] font-semibold">
                  {t.off.wipe.failed}
                </p>
              )}
              <div className="flex flex-col sm:flex-row gap-2">
                <Button variant="danger" fullWidth onClick={handleDeleteAll}>
                  {t.privacy.confirmYesBtn}
                </Button>
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => setConfirmDelete(false)}
                >
                  {t.privacy.cancelBtn}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}
