/**
 * /registers/[id] – Dual-view record detail page.
 * Renders RegisterView and DigitalRecordView from the exact same VisitRecord.
 * Editing any field updates localStorage and both views immediately.
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { RegisterView } from "@/components/RegisterView";
import { DigitalRecordView } from "@/components/DigitalRecordView";
import { deleteRecord, getRecord, updateRecord } from "@/lib/storage";
import type { FieldKey, Status, VisitRecord } from "@/lib/types";

export default function RegisterDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = typeof params?.id === "string" ? params.id : "";

  const [record, setRecord] = useState<VisitRecord | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    if (id) {
      setRecord(getRecord(id));
    }
    setLoaded(true);
  }, [id]);

  function handleEditField(
    key: FieldKey,
    newValue: string | number | boolean | undefined,
    newStatus: Status,
    note?: string
  ) {
    if (!record) return;

    const nextValues = { ...(record.values ?? {}) };
    if (newValue === undefined) {
      delete nextValues[key];
    } else {
      (nextValues as Record<string, unknown>)[key] = newValue;
    }

    const nextMeta = {
      ...(record.meta ?? {}),
      [key]: {
        ...(record.meta?.[key] ?? {}),
        status: newStatus,
        note,
      },
    };

    const patch: Partial<VisitRecord> = {
      values: nextValues,
      meta: nextMeta,
      ...(key === "woman_name"
        ? { beneficiary_name: typeof newValue === "string" ? newValue : undefined }
        : {}),
      ...(key === "visit_date"
        ? { visit_date: typeof newValue === "string" ? newValue : undefined }
        : {}),
      ...(key === "next_visit"
        ? { next_visit_date: typeof newValue === "string" ? newValue : undefined }
        : {}),
    };

    const updated = updateRecord(record.id, patch);
    if (updated) {
      setRecord(updated);
    }
  }

  function handleDelete() {
    if (!record) return;
    deleteRecord(record.id);
    router.push("/registers");
  }

  return (
    <>
      <div className="no-print">
        <AppHeader title="Record Detail" showBack showHome />
      </div>

      <main className="max-w-3xl mx-auto px-4 pt-6 pb-16 space-y-6">
        {!loaded ? (
          <div className="rounded-2xl bg-white border border-brand-border px-6 py-10 text-center text-[18px] text-gray-500">
            Load ho raha hai…
          </div>
        ) : !record ? (
          <div className="rounded-2xl bg-white border border-brand-border px-6 py-10 text-center space-y-4">
            <h2 className="text-[20px] font-bold text-brand-text">
              Record nahi mila / Record not found
            </h2>
            <p className="text-[16px] text-gray-500">
              Ho sakta hai yeh record delete ho gaya ho ya ID galat ho.
            </p>
            <Link
              href="/registers"
              className="inline-flex items-center justify-center w-full rounded-xl bg-brand-teal text-white font-bold px-6 py-4 min-h-[56px] text-[18px]"
            >
              ← Sab records dekhein
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Shared source indicator */}
            <div className="no-print rounded-xl bg-teal-50 border border-teal-200 px-4 py-3 text-[16px] font-semibold text-teal-900">
              Both generated from record #{record.id.slice(0, 8)}
            </div>

            {/* 1. Register View (prints cleanly) */}
            <RegisterView record={record} />

            {/* 2. Structured Digital Record (with Edit field propagation) */}
            <DigitalRecordView record={record} onEditField={handleEditField} />

            {/* Delete with explicit confirmation */}
            <div className="no-print pt-2 space-y-3">
              {!confirmingDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="w-full rounded-xl border border-red-300 bg-red-50 text-brand-error font-bold px-6 py-4 min-h-[56px] text-[18px] hover:bg-red-100 transition-colors"
                >
                  🗑️ Record delete karein
                </button>
              ) : (
                <div className="rounded-2xl border border-red-300 bg-red-50 p-4 space-y-3">
                  <p className="font-bold text-[18px] text-brand-error">
                    Pakka delete karna hai? Yeh wapas nahi aayega.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleDelete}
                      className="flex-1 rounded-xl bg-brand-error text-white font-bold px-4 py-3 min-h-[56px] text-[18px]"
                    >
                      Haan, delete karein
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(false)}
                      className="flex-1 rounded-xl border border-gray-300 bg-white text-gray-700 font-semibold px-4 py-3 min-h-[56px] text-[18px]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <Link
                href="/registers"
                className="flex items-center justify-center w-full rounded-xl border border-gray-300 bg-white px-6 py-4 min-h-[56px] text-[18px] font-medium text-gray-700 hover:border-teal-700 hover:bg-teal-50 transition-colors"
              >
                ← Sab records / All registers
              </Link>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
