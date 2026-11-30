/**
 * PrivacySheet – Honest privacy & limitations modal with "Delete all data" confirmation.
 */

"use client";

import React, { useState } from "react";
import { BottomSheet, Button } from "@/components/ui";
import { RECORDS_STORAGE_KEY } from "@/lib/storage";
import { HOUSEHOLDS_STORAGE_KEY } from "@/lib/households";
import { FOLLOWUPS_STORAGE_KEY } from "@/lib/followups";
import { DEMO_SEEDED_KEY } from "@/lib/demo-seed";

interface PrivacySheetProps {
  open: boolean;
  onClose: () => void;
  onDataDeleted?: () => void;
}

export function PrivacySheet({ open, onClose, onDataDeleted }: PrivacySheetProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletedBanner, setDeletedBanner] = useState(false);

  function handleDeleteAll() {
    try {
      localStorage.removeItem(RECORDS_STORAGE_KEY);
      localStorage.removeItem(HOUSEHOLDS_STORAGE_KEY);
      localStorage.removeItem(FOLLOWUPS_STORAGE_KEY);
      sessionStorage.removeItem("asha.draft");
      // Keep demo_seeded flag as "1" so deleted data does not silently reappear on refresh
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
      title="Privacy, Limitations & Data"
    >
      <div className="space-y-4">
        <ul className="space-y-2 text-[14px] list-disc list-inside" style={{ color: "var(--text-primary)" }}>
          <li>
            <strong>Voice processing:</strong> In Chrome/Edge, live speech recognition is processed by the browser&apos;s online speech service and requires an internet connection.
          </li>
          <li>
            <strong>Local device storage:</strong> Records are stored unencrypted in this browser&apos;s <code>localStorage</code> on this device only.
          </li>
          <li>
            <strong>Synthetic demo data:</strong> Pre-loaded sample records and simulated narrations are synthetic and clearly labelled <strong>Demo</strong> / <strong>Simulated</strong>.
          </li>
          <li>
            <strong>Not an official government app:</strong> Layouts are illustrative and not connected to any government portal.
          </li>
          <li>
            <strong>Not clinical advice:</strong> The app performs no medical diagnosis or clinical recommendations.
          </li>
        </ul>

        {deletedBanner && (
          <div
            role="status"
            className="rounded-xl p-3 text-[14px] font-semibold"
            style={{ background: "var(--green-soft)", color: "var(--green-dk)" }}
          >
            All local visits, households, and follow-ups have been deleted from this device.
          </div>
        )}

        <div className="border-t pt-4 space-y-3" style={{ borderColor: "var(--border)" }}>
          {!confirmDelete ? (
            <div className="flex flex-col sm:flex-row gap-2.5">
              <Button
                variant="danger"
                fullWidth
                onClick={() => setConfirmDelete(true)}
              >
                Delete all data
              </Button>
              <Button variant="secondary" fullWidth onClick={onClose}>
                Close
              </Button>
            </div>
          ) : (
            <div
              className="rounded-xl p-4 space-y-3"
              style={{ background: "var(--red-soft)", color: "var(--red-dk)" }}
            >
              <p className="text-[14px] font-semibold">
                Are you sure? This will permanently erase all saved visits, households, and follow-ups on this device.
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <Button variant="danger" fullWidth onClick={handleDeleteAll}>
                  Yes, delete all data
                </Button>
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}

