/**
 * /registers/[id] – Dual-view record detail page, localized.
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { RegisterView } from "@/components/RegisterView";
import { DigitalRecordView } from "@/components/DigitalRecordView";
import { FieldEditor } from "@/components/FieldEditors";
import { VisitComparisonCard } from "@/components/VisitComparisonCard";
import {
  BottomSheet,
  Button,
  Card,
  EmptyState,
  Icon,
  SegmentedControl,
} from "@/components/ui";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { deleteRecord, getRecord, updateRecord } from "@/lib/storage";
import { getPreviousConfirmedVisit } from "@/lib/households";
import type { FieldKey, Status, VisitRecord } from "@/lib/types";

type ViewTab = "register" | "digital";

export default function RegisterDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = typeof params?.id === "string" ? params.id : "";
  const [lang] = useAppLang();
  const t = getTranslations(lang);

  const [record, setRecord] = useState<VisitRecord | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<ViewTab>("register");
  const [editingKey, setEditingKey] = useState<FieldKey | null>(null);
  const [deleteSheetOpen, setDeleteSheetOpen] = useState(false);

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
    deleteRecord(record.id);
    router.push("/registers");
  }

  return (
    <>
      <div className="no-print">
        <AppHeader title={t.registers.detailTitle} showBack showHome />
      </div>

      <main className="max-w-5xl mx-auto px-5 py-6 space-y-6 screen-enter">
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
            <Card raised className="no-print max-w-[480px] md:max-w-none space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-primary-tint text-primary-ink flex items-center justify-center shrink-0 check-scale-in">
                  <Icon name="check" size={22} />
                </div>
                <div>
                  <h2 className="text-h2 font-bold text-ink">
                    {t.registers.savedTitle}
                  </h2>
                </div>
              </div>

              <div className="inline-flex items-center rounded-full bg-primary-tint text-primary-ink px-3.5 py-1.5 text-caption font-semibold">
                {t.registers.bothGenerated(record.id.slice(0, 8))}
              </div>

              {record.household_id && (
                <div>
                  <Link
                    href={`/households/${record.household_id}`}
                    className="inline-flex items-center gap-1.5 text-secondary font-bold text-primary-ink underline min-h-[48px]"
                  >
                    <span>View household timeline →</span>
                  </Link>
                </div>
              )}
            </Card>

            {record.household_id && (
              <div className="no-print">
                <VisitComparisonCard
                  previousVisit={getPreviousConfirmedVisit(
                    record.household_id,
                    record.id
                  )}
                  current={record}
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
              <Link href="/visit" className="block">
                <Button size="lg" fullWidth>
                  {t.registers.newVisit}
                </Button>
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
                  className="text-danger hover:bg-[#FBE0D8]"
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
    </>
  );
}
