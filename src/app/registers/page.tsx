/**
 * /registers – Structured Register & Visit History.
 * Readable table on desktop, compact cards on mobile, with search and filters.
 */

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell, TopBar } from "@/components/AppShell";
import { InputModeTag } from "@/components/InputModeTag";
import { listRecords, RECORDS_STORAGE_KEY } from "@/lib/storage";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { formatDisplayDate } from "@/lib/dates";
import { getTranslations, useAppLang } from "@/lib/i18n";
import type { VisitRecord } from "@/lib/types";

type FilterMode = "all" | "real" | "simulated" | "recent";

export default function RegistersPage() {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const [records, setRecords] = useState<VisitRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterMode>("all");

  useEffect(() => {
    seedDemoDataIfNeeded();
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

  const sevenDaysAgo = (() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split("T")[0];
  })();

  const filtered = records.filter((rec) => {
    const name = (rec.values?.woman_name ?? rec.beneficiary_name ?? "").toLowerCase();
    const visitDate = rec.values?.visit_date ?? rec.visit_date ?? "";
    const narration = (rec.raw_narration ?? "").toLowerCase();
    const q = search.trim().toLowerCase();

    if (q && !name.includes(q) && !visitDate.includes(q) && !narration.includes(q)) {
      return false;
    }

    if (filter === "real" && rec.input_mode === "simulated") return false;
    if (filter === "simulated" && rec.input_mode !== "simulated") return false;
    if (filter === "recent" && visitDate < sevenDaysAgo) return false;
    return true;
  });

  return (
    <AppShell>
      <TopBar
        title="Register & Visits"
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "Search name, date or notes…",
        }}
        actions={
          <Link href="/visit">
            <button className="btn-primary text-[13px] px-4 py-2 min-h-[38px]">
              + New Visit
            </button>
          </Link>
        }
      />

      <main className="page-content">
        {/* Filter chips */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "all", label: `All (${records.length})` },
                { id: "recent", label: "Last 7 days" },
                { id: "real", label: "Live / Typed" },
                { id: "simulated", label: "Demo / Simulated" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className="px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-colors"
                style={
                  filter === tab.id
                    ? { background: "var(--teal-800)", color: "#fff" }
                    : { background: "var(--bg-cream)", color: "var(--text-secondary)" }
                }
              >
                {tab.label}
              </button>
            ))}
          </div>

          <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
            Showing {filtered.length} record{filtered.length === 1 ? "" : "s"}
          </p>
        </div>

        {!loaded ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton h-20 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card p-12 text-center animate-fade-in">
            <div className="text-5xl mb-4">📋</div>
            <h2 className="font-bold text-[18px] mb-2" style={{ color: "var(--text-primary)" }}>
              {search || filter !== "all" ? "No matching records" : t.registers.emptyTitle}
            </h2>
            <p className="text-[14px] mb-5" style={{ color: "var(--text-secondary)" }}>
              {search || filter !== "all"
                ? "Try clearing your search or changing the filter."
                : t.registers.emptySubtitle}
            </p>
            {!search && filter === "all" && (
              <Link href="/visit">
                <button className="btn-primary">{t.registers.firstVisitBtn}</button>
              </Link>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block card overflow-hidden animate-fade-in">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr
                      className="border-b text-[12px] uppercase tracking-wider"
                      style={{
                        background: "var(--bg-cream)",
                        borderColor: "var(--border)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      <th className="py-3.5 px-4 font-semibold">Beneficiary</th>
                      <th className="py-3.5 px-4 font-semibold">Visit Date</th>
                      <th className="py-3.5 px-4 font-semibold">Month</th>
                      <th className="py-3.5 px-4 font-semibold">Weight</th>
                      <th className="py-3.5 px-4 font-semibold">Iron</th>
                      <th className="py-3.5 px-4 font-semibold">Next Visit</th>
                      <th className="py-3.5 px-4 font-semibold">Source</th>
                      <th className="py-3.5 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: "var(--border)" }}>
                    {filtered.map((rec) => {
                      const name = rec.values?.woman_name ?? rec.beneficiary_name ?? "—";
                      const visitDate = rec.values?.visit_date ?? rec.visit_date;
                      const nextVisit = rec.values?.next_visit ?? rec.next_visit_date;
                      const month = rec.values?.pregnancy_month;
                      const weight = rec.values?.weight_kg;
                      const iron = rec.values?.iron_given;

                      return (
                        <tr key={rec.id} className="hover:bg-gray-50/70 transition-colors">
                          <td className="py-3.5 px-4">
                            <Link
                              href={`/registers/${rec.id}`}
                              className="font-semibold text-[14px] hover:underline flex items-center gap-2.5"
                              style={{ color: "var(--text-primary)", textDecoration: "none" }}
                            >
                              <span
                                className="avatar avatar-sm font-bold shrink-0"
                                style={{ background: "var(--teal-50)", color: "var(--teal-800)" }}
                              >
                                {name.slice(0, 2).toUpperCase()}
                              </span>
                              <span>{name}</span>
                            </Link>
                          </td>
                          <td className="py-3.5 px-4 text-[14px]" style={{ color: "var(--text-secondary)" }}>
                            {formatDisplayDate(visitDate)}
                          </td>
                          <td className="py-3.5 px-4 text-[14px]" style={{ color: "var(--text-primary)" }}>
                            {month ? `${month} mo` : "—"}
                          </td>
                          <td className="py-3.5 px-4 text-[14px]" style={{ color: "var(--text-primary)" }}>
                            {weight !== undefined ? `${weight} kg` : "—"}
                          </td>
                          <td className="py-3.5 px-4 text-[14px]">
                            {iron === true ? (
                              <span className="badge badge-green">Yes</span>
                            ) : iron === false ? (
                              <span className="badge badge-grey">No</span>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-[14px]" style={{ color: "var(--text-secondary)" }}>
                            {nextVisit ? formatDisplayDate(nextVisit) : "—"}
                          </td>
                          <td className="py-3.5 px-4">
                            <InputModeTag mode={rec.input_mode} size="sm" />
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <Link
                              href={`/registers/${rec.id}`}
                              className="btn-ghost text-[13px] py-1 px-3"
                              style={{ textDecoration: "none" }}
                            >
                              Open →
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards */}
            <ul className="md:hidden space-y-3 stagger" aria-label="Saved visit records">
              {filtered.map((rec) => {
                const name = rec.values?.woman_name ?? rec.beneficiary_name ?? "—";
                const visitDate = rec.values?.visit_date ?? rec.visit_date;
                const nextVisit = rec.values?.next_visit ?? rec.next_visit_date;

                return (
                  <li key={rec.id}>
                    <Link href={`/registers/${rec.id}`} style={{ textDecoration: "none" }}>
                      <div className="card card-hover p-4 flex items-start gap-3.5">
                        <div
                          className="avatar avatar-md font-bold shrink-0"
                          style={{ background: "var(--teal-50)", color: "var(--teal-800)" }}
                        >
                          {name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
                            <h2 className="font-bold text-[16px] truncate" style={{ color: "var(--text-primary)" }}>
                              {name}
                            </h2>
                            <InputModeTag mode={rec.input_mode} size="sm" />
                          </div>
                          <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                            {t.registers.visitLabel}: {formatDisplayDate(visitDate)}
                          </p>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {rec.values?.pregnancy_month && (
                              <span className="badge badge-teal">Month {rec.values.pregnancy_month}</span>
                            )}
                            {rec.values?.weight_kg !== undefined && (
                              <span className="badge badge-grey">{rec.values.weight_kg} kg</span>
                            )}
                            {nextVisit && (
                              <span className="badge badge-amber">
                                Next: {formatDisplayDate(nextVisit)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </main>
    </AppShell>
  );
}
