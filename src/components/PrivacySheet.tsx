/**
 * PrivacySheet – Honest privacy & limitations modal with "Delete all data" confirmation, localized.
 */

"use client";

import React, { useState } from "react";
import { BottomSheet, Button } from "@/components/ui";
import { RECORDS_STORAGE_KEY } from "@/lib/storage";
import { HOUSEHOLDS_STORAGE_KEY } from "@/lib/households";
import { FOLLOWUPS_STORAGE_KEY } from "@/lib/followups";
import { DEMO_SEEDED_KEY } from "@/lib/demo-seed";
import { getTranslations, useAppLang } from "@/lib/i18n";

interface PrivacySheetProps {
  open: boolean;
  onClose: () => void;
  onDataDeleted?: () => void;
}

export function PrivacySheet({ open, onClose, onDataDeleted }: PrivacySheetProps) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletedBanner, setDeletedBanner] = useState(false);

  function handleDeleteAll() {
    try {
      localStorage.removeItem(RECORDS_STORAGE_KEY);
      localStorage.removeItem(HOUSEHOLDS_STORAGE_KEY);
      localStorage.removeItem(FOLLOWUPS_STORAGE_KEY);
      sessionStorage.removeItem("asha.draft");
      localStorage.setItem(DEMO_SEEDED_KEY, "1");
    } catch {
      // Ignore storage errors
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
