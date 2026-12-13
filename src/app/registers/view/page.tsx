/**
 * /registers/view?id=… – Dual-view record detail page, localized.
 * Query-string id (not a path segment) so one cached page works offline for every record.
 */

"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell, TopBar } from "@/components/AppShell";
import { RegisterView } from "@/components/RegisterView";
import { DigitalRecordView } from "@/components/DigitalRecordView";
import { FieldEditor } from "@/components/FieldEditors";
import { ContinuityCard } from "@/components/ContinuityCard";
import {
  BottomSheet,
  Button,
  Card,
  EmptyState,
  Icon,
  SegmentedControl,
} from "@/components/ui";
import { RecordSyncBadge, SavedMessage } from "@/components/SyncStatus";
import { useLocalData } from "@/lib/localData";
import { handsFreeCopy } from "@/lib/tourCopy";
import { currentWorklist } from "@/lib/worklist";
import { transact } from "@/lib/db/localStore";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { deleteRecord, getRecord, updateRecord } from "@/lib/storage";
import { getHouseholdTimeline } from "@/lib/households";
import { buildContinuity, getVisitBefore } from "@/lib/continuity";
import { listFollowUps } from "@/lib/followups";
import { householdHref } from "@/lib/routes";
import { SafetyAlert } from "@/components/SafetyAlert";
import { screenRecord } from "@/lib/clinical/referralRules";
import { visitReadings } from "@/lib/clinical/slip";
import { getHousehold } from "@/lib/households";
import type { FieldKey, Status, VisitRecord } from "@/lib/types";

type ViewTab = "register" | "digital";

export default function RegisterDetailPage() {
  return (
    <Suspense fallback={null}>
      <RegisterDetailInner />
    </Suspense>
  );
}

function RegisterDetailInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const id = searchParams?.get("id") ?? "";
  const [lang] = useAppLang();
  const t = getTranslations(lang);

  const [record, setRecord] = useState<VisitRecord | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<ViewTab>("register");
  const [editingKey, setEditingKey] = useState<FieldKey | null>(null);
  const [deleteSheetOpen, setDeleteSheetOpen] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);

  useEffect(() => {
    if (id) {
      setRecord(getRecord(id));
    }
    setLoaded(true);
  }, [id]);
  useLocalData(() => {
    if (id) setRecord(getRecord(id));
  });

  // Only right after saving: an old record opened from the list is not the end of a visit.
  const justSaved = record && Date.now() - Date.parse(record.created_at) < 15 * 60_000;
  const nextVisit = justSaved
    ? currentWorklist().find((i) => i.household_id !== record.household_id && (i.priority || i.bucket === "overdue" || i.bucket === "today"))
    : undefined;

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
        ? {
            beneficiary_name:
              typeof newValue === "string" ? newValue : undefined,
          }
        : {}),
      ...(key === "visit_date"
        ? { visit_date: typeof newValue === "string" ? newValue : undefined }
        : {}),
      ...(key === "next_visit"
        ? {
            next_visit_date:
              typeof newValue === "string" ? newValue : undefined,
          }
        : {}),
    };

    const updated = updateRecord(record.id, patch);
    if (updated) {
      setRecord(updated);
    }
    setEditingKey(null);
  }

  function handleDelete() {
    if (!record) return;
    void transact(() => deleteRecord(record.id))
      .then(() => router.push("/registers"))
      .catch(() => {
        setDeleteSheetOpen(false);
        setDeleteFailed(true);
      });
  }

  return (
    <AppShell>
      <div className="no-print">
        <TopBar title={t.registers.detailTitle} showBack />
      </div>

      <main className="page-content space-y-6 animate-fade-in">
        {deleteFailed && (
          <p role="alert" className="card p-4 text-[14px] font-semibold text-[var(--red-dk)]">
            {t.off.store.writeFailed}
          </p>
        )}
        {!loaded ? (
          <Card className="py-10 text-center text-body text-ink-soft">
            {t.registers.loading}
          </Card>
        ) : !record ? (
          <div className="max-w-[480px] mx-auto">
            <EmptyState
              hindiTitle={t.registers.notFoundTitle}
              englishSubtitle={t.registers.notFoundSubtitle}
              action={
                <Link href="/registers" className="block">
                  <Button fullWidth>{t.registers.allRecordsBtn}</Button>
                </Link>
              }
            />
          </div>
        ) : (
          <div className="space-y-6">
            <Card raised className="no-print max-w-[480px] md:max-w-none">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center shrink-0 check-scale-in">
                  <Icon name="check" size={24} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-h2 font-bold text-ink">{t.registers.savedTitle}</h2>
                  {justSaved ? <SavedMessage recordId={record.id} /> : <RecordSyncBadge recordId={record.id} />}
                </div>
              </div>
              {record.household_id && (
                <Link href={householdHref(record.household_id)} className="btn-secondary w-full mt-4 min-h-[52px] justify-center">
                  {t.finale.cont.title}
                </Link>
              )}
              {nextVisit && (
                <Link href={`/visit?householdId=${encodeURIComponent(nextVisit.household_id)}`} className="btn-accent w-full mt-2 min-h-[52px] justify-center text-center !whitespace-normal">
                  {handsFreeCopy(lang).next(nextVisit.household_name)}
                </Link>
              )}
            </Card>

            <div className="no-print">
              <SafetyAlert
                subject={{
                  household: record.household_id ? getHousehold(record.household_id) : null,
                  personName: record.values?.woman_name ?? record.beneficiary_name ?? "",
                  module: "maternal",
                  readings: visitReadings(
                    record.values ?? {},
                    (key) => ["missing", "needs_check", "not_recorded"].includes(record.meta?.[key as FieldKey]?.status ?? "extracted"),
                    record.raw_narration ?? "",
                    record.values?.visit_date ?? record.created_at.slice(0, 10)
                  ),
                  hits: screenRecord(record),
                  simulated: record.input_mode === "simulated",
                }}
              />
            </div>

            {record.household_id && (
              <div className="no-print">
                <ContinuityCard
                  continuity={buildContinuity(
                    record,
                    getVisitBefore(getHouseholdTimeline(record.household_id), record),
                    listFollowUps(record.household_id)
                  )}
                />
              </div>
            )}

            <div className="md:hidden no-print">
              <SegmentedControl
                ariaLabel="Switch view"
                value={activeTab}
                onChange={setActiveTab}
                options={[
                  { value: "register", label: t.registers.registerTab },
                  { value: "digital", label: t.registers.digitalTab },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <div
                className={
                  activeTab === "register"
                    ? "block"
                    : "hidden md:block print:block"
                }
              >
                <RegisterView record={record} />
              </div>

              <div
                className={
                  activeTab === "digital"
                    ? "block"
                    : "hidden md:block print:hidden"
                }
              >
                <DigitalRecordView
                  record={record}
                  onRequestEditField={(k) => setEditingKey(k)}
                />
              </div>
            </div>

            <div className="no-print max-w-[480px] mx-auto space-y-3 pt-2">
              <Link
                href="/visit"
                className="btn-accent w-full !min-h-[56px] text-[17px]"
                style={{ textDecoration: "none" }}
              >
                {t.registers.newVisit}
              </Link>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Button
                  variant="secondary"
                  size="md"
                  fullWidth
                  onClick={() => window.print()}
                >
                  <Icon name="print" size={18} />
                  <span>{t.registers.printBtn}</span>
                </Button>

                <Button
                  variant="ghost"
                  size="md"
                  fullWidth
                  onClick={() => setDeleteSheetOpen(true)}
                  className="text-danger hover:bg-[var(--red-soft)]"
                >
                  <Icon name="trash" size={18} />
                  <span>{t.registers.deleteBtn}</span>
                </Button>
              </div>
            </div>

            <BottomSheet
              open={editingKey !== null}
              onClose={() => setEditingKey(null)}
              title={editingKey ? t.fields[editingKey] : t.confirm.editBtn}
            >
              {editingKey && (
                <FieldEditor
                  fieldKey={editingKey}
                  currentValue={record.values?.[editingKey]}
                  onSave={(val, status, note) =>
                    handleEditField(editingKey, val, status, note)
                  }
                  onCancel={() => setEditingKey(null)}
                />
              )}
            </BottomSheet>

            <BottomSheet
              open={deleteSheetOpen}
              onClose={() => setDeleteSheetOpen(false)}
              title={t.registers.deleteConfirmTitle}
            >
              <p className="text-body text-ink-soft mb-4">
                {t.registers.deleteConfirmBody}
              </p>
              <div className="space-y-2.5">
                <Button variant="danger" fullWidth onClick={handleDelete}>
                  {t.registers.deleteYes}
                </Button>
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => setDeleteSheetOpen(false)}
                >
                  {t.registers.cancel}
                </Button>
              </div>
            </BottomSheet>
          </div>
        )}
      </main>
    </AppShell>
  );
}
