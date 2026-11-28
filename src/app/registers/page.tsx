/**
 * /registers – Saved registers list page.
 * Lists confirmed records newest first with beneficiary, visit date,
 * next visit, and a "Simulated input" badge when input_mode === "simulated".
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { InputModeTag } from "@/components/InputModeTag";
import { listRecords, RECORDS_STORAGE_KEY } from "@/lib/storage";
import { formatDisplayDate } from "@/lib/dates";
import type { VisitRecord } from "@/lib/types";

export default function RegistersPage() {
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
      <AppHeader title="Purane Record / Registers" showBack showHome />

      <main className="max-w-lg mx-auto px-4 pt-6 pb-16 space-y-6">
        {loaded && records.length === 0 ? (
          <div className="rounded-2xl bg-white border border-brand-border px-6 py-12 text-center space-y-4">
            <h2 className="text-[20px] font-bold text-brand-text">
              Abhi koi record nahi. Pehla daura shuru karein.
            </h2>
            <p className="text-[16px] text-gray-500">
              No saved records yet. Start your first household visit.
            </p>
            <Link
              href="/visit"
              className="inline-flex flex-col items-center justify-center w-full rounded-2xl bg-brand-teal text-white px-6 py-4 min-h-[64px] text-[18px] font-bold hover:bg-teal-800 transition-colors"
            >
              <span>Ghar ka daura shuru karein</span>
              <span className="text-[14px] font-normal opacity-90">
                Start household visit
              </span>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-[16px] font-semibold text-gray-700">
                Kul records: {records.length}
              </p>
              <Link
                href="/visit"
                className="rounded-xl bg-brand-teal text-white font-bold px-4 py-2.5 min-h-[48px] text-[15px] hover:bg-teal-800 inline-flex items-center"
              >
                + Naya Daura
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
                    <Link
                      href={`/registers/${rec.id}`}
                      className="block rounded-2xl border border-brand-border bg-white px-5 py-4 hover:border-teal-700 hover:bg-teal-50/40 transition-colors space-y-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h2 className="text-[20px] font-bold text-brand-text">
                          {name}
                        </h2>
                        <div className="flex flex-wrap gap-1.5">
                          <InputModeTag mode={rec.input_mode} size="sm" />
                        </div>
                      </div>

                      <div className="text-[16px] text-gray-600 space-y-0.5">
                        <p>
                          <span className="font-semibold">Mulaakat:</span>{" "}
                          {formatDisplayDate(visitDate)}
                        </p>
                        <p>
                          <span className="font-semibold">Agali visit:</span>{" "}
                          {nextVisit ? formatDisplayDate(nextVisit) : "—"}
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <Link
          href="/"
          className="flex items-center justify-center w-full rounded-xl border border-gray-300 bg-white px-6 py-4 min-h-[56px] text-[18px] font-medium text-gray-700 hover:border-teal-700 hover:bg-teal-50 transition-colors"
        >
          ← Wapas / Back to Home
        </Link>
      </main>
    </>
  );
}
