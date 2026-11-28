/**
 * /registers – Saved registers list page, localized to the selected language.
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { InputModeTag } from "@/components/InputModeTag";
import { Avatar, Button, Card, EmptyState } from "@/components/ui";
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

      <main className="max-w-[480px] mx-auto px-5 py-6 space-y-5 screen-enter">
        {!loaded ? (
          <Card className="py-10 text-center text-body text-ink-soft">
            {t.registers.loading}
          </Card>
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
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-secondary font-semibold text-ink-soft">
                {t.registers.totalRecords(records.length)}
              </p>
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
                      <Card
                        raised
                        className="min-h-[64px] flex items-start gap-3.5 group-hover:border-primary transition-colors"
                      >
                        <Avatar name={name} />

                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h2 className="text-h2 font-bold text-ink break-words min-w-0">
                              {name}
                            </h2>
                            {rec.input_mode === "simulated" && (
                              <InputModeTag mode="simulated" size="sm" />
                            )}
                          </div>

                          <p className="text-secondary text-ink-soft">
                            {t.registers.visitLabel}: {formatDisplayDate(visitDate)}
                          </p>

                          {nextVisit && (
                            <span className="inline-flex items-center rounded-full bg-bg-deep border border-line px-3 py-1 text-caption font-semibold text-ink-soft">
                              {t.registers.nextVisitLabel}:{" "}
                              {formatDisplayDate(nextVisit)}
                            </span>
                          )}
                        </div>
                      </Card>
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
