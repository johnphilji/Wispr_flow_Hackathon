/**
 * /registers – Saved registers list page, localized to the selected language.
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { InputModeTag } from "@/components/InputModeTag";
import { Avatar, Button, EmptyState } from "@/components/ui";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { listRecords, RECORDS_STORAGE_KEY } from "@/lib/storage";
import { formatDisplayDate } from "@/lib/dates";
import type { VisitRecord } from "@/lib/types";

export default function RegistersPage() {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const [records, setRecords] = useState<VisitRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setRecords(listRecords());
    setLoaded(true);

    function handleStorage(e: StorageEvent) {
      if (e.key === RECORDS_STORAGE_KEY || e.key === null) {
        setRecords(listRecords());
      }
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  return (
    <>
      <AppHeader title={t.registers.headerTitle} showBack showHome />

      <main className="max-w-[480px] mx-auto px-5 py-5 screen-enter">
        {!loaded ? (
          <div className="space-y-3 mt-2">
            {[1,2,3].map(i => (
              <div key={i} className="rounded-[20px] border border-line bg-surface-raised h-24 animate-pulse" />
            ))}
          </div>
        ) : records.length === 0 ? (
          <EmptyState
            hindiTitle={t.registers.emptyTitle}
            englishSubtitle={t.registers.emptySubtitle}
            action={
              <Link href="/visit" className="block">
                <Button size="lg" fullWidth>
                  {t.registers.firstVisitBtn}
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2 pt-1">
              <div>
                <p className="text-[17px] font-bold text-ink">
                  {t.registers.totalRecords(records.length)}
                </p>
                <p className="text-caption text-ink-soft">Newest first</p>
              </div>
              <Link href="/visit">
                <Button size="md">{t.registers.newVisit}</Button>
              </Link>
            </div>

            <ul className="space-y-3" aria-label="Saved visit records">
              {records.map((rec) => {
                const name =
                  rec.values?.woman_name ?? rec.beneficiary_name ?? "—";
                const visitDate = rec.values?.visit_date ?? rec.visit_date;
                const nextVisit =
                  rec.values?.next_visit ?? rec.next_visit_date;

                return (
                  <li key={rec.id}>
                    <Link href={`/registers/${rec.id}`} className="block group">
                      <div className="rounded-[20px] border border-line bg-surface-raised shadow-card group-hover:border-primary group-hover:shadow-warm transition-all duration-150 p-4">
                        <div className="flex items-start gap-3.5">
                          <Avatar name={name} />

                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
                              <h2 className="text-[17px] font-bold text-ink break-words min-w-0">{name}</h2>
                              {rec.input_mode === "simulated" && (
                                <InputModeTag mode="simulated" size="sm" />
                              )}
                            </div>

                            <p className="text-[14px] text-ink-soft">
                              {t.registers.visitLabel}: {formatDisplayDate(visitDate)}
                            </p>

                            {nextVisit && (
                              <div className="mt-2">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-tint border border-primary/20 text-primary-ink px-3 py-1 text-[12px] font-semibold">
                                  <span>📅</span>
                                  {t.registers.nextVisitLabel}: {formatDisplayDate(nextVisit)}
                                </span>
                              </div>
                            )}
                          </div>
                          <span className="text-ink-faint group-hover:text-primary transition-colors mt-1 shrink-0">›</span>
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </main>
    </>
  );
}
