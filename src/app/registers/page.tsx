/**
 * /registers – Localized Structured Register & Visit History.
 * Table on desktop (>= 768px), stacked cards on mobile (< 768px).
 */

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BookOpen, Plus, Table2 } from "lucide-react";
import { safetyCopy } from "@/lib/clinical/copy";
import { AppShell, TopBar } from "@/components/AppShell";
import { InputModeTag } from "@/components/InputModeTag";
import { listRecords } from "@/lib/storage";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { addDaysISO, formatDisplayDate, todayISO } from "@/lib/dates";
import { useLocalData } from "@/lib/localData";
import { getTranslations, useAppLang } from "@/lib/i18n";
import type { VisitRecord } from "@/lib/types";
import { recordHref } from "@/lib/routes";
import { avatarTone, initials } from "@/lib/avatarTone";

type FilterMode = "all" | "real" | "simulated" | "recent";

export default function RegistersPage() {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const [records, setRecords] = useState<VisitRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterMode>("all");

  useLocalData(() => {
    seedDemoDataIfNeeded();
    setRecords(listRecords());
    setLoaded(true);
  });

  const sevenDaysAgo = addDaysISO(todayISO(), -7);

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
        title={t.registerList.title}
        search={{
          value: search,
          onChange: setSearch,
          placeholder: t.registerList.searchPlaceholder,
        }}
        actions={
          <Link
            href="/visit"
            className="btn-accent !min-h-[40px] !py-1.5 !px-3.5 text-[13px] gap-1.5 whitespace-nowrap"
            style={{ textDecoration: "none" }}
          >
            <Plus size={15} aria-hidden="true" />
            <span className="hidden sm:inline">{t.ops.ui.newVisitShort}</span>
          </Link>
        }
      />

      <main className="page-content space-y-5">
        <div className="space-y-1">
          <p className="label-caps">{t.nav.register}</p>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="page-title">{t.registerList.title}</h1>
            <p className="page-meta">{t.registerList.showing(filtered.length)}</p>
          </div>
          <Link href="/registers/pregnancy" className="btn-secondary gap-2 !min-h-[48px] !mt-3" style={{ textDecoration: "none" }}>
            <Table2 size={17} aria-hidden="true" />
            {safetyCopy(lang).registerTitle} · CSV
          </Link>
        </div>

        <div className="seg" role="group" aria-label={t.registerList.title}>
          {(
            [
              { id: "all", label: t.registerList.filterAll(records.length) },
              { id: "recent", label: t.registerList.filterRecent },
              { id: "real", label: t.registerList.filterReal },
              { id: "simulated", label: t.registerList.filterSimulated },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              aria-pressed={filter === tab.id}
              className="seg-btn"
            >
              {tab.label}
            </button>
          ))}
        </div>

        {!loaded ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton h-20 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card p-8 sm:p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-bg-deep text-ink flex items-center justify-center mx-auto">
              <BookOpen size={22} />
            </div>
            <h2 className="font-bold text-[18px] text-ink">
              {search || filter !== "all"
                ? t.registerList.emptyMatchTitle
                : t.registers.emptyTitle}
            </h2>
            <p className="text-[14px] text-ink-soft">
              {search || filter !== "all"
                ? t.registerList.emptyMatchSub
                : t.registers.emptySubtitle}
            </p>
            {!search && filter === "all" && (
              <div className="pt-2">
                <Link href="/visit" className="btn-accent" style={{ textDecoration: "none" }}>
                  {t.registers.firstVisitBtn}
                </Link>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table (>= 768px) */}
            <div className="hidden md:block card overflow-hidden">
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
                      <th className="py-3.5 px-4 font-semibold">{t.registerList.colBeneficiary}</th>
                      <th className="py-3.5 px-4 font-semibold">{t.registerList.colVisitDate}</th>
                      <th className="py-3.5 px-4 font-semibold">{t.registerList.colMonth}</th>
                      <th className="py-3.5 px-4 font-semibold">{t.registerList.colWeight}</th>
                      <th className="py-3.5 px-4 font-semibold">{t.registerList.colIron}</th>
                      <th className="py-3.5 px-4 font-semibold">{t.registerList.colNextVisit}</th>
                      <th className="py-3.5 px-4 font-semibold">{t.registerList.colSource}</th>
                      <th className="py-3.5 px-4 font-semibold text-right">{t.registerList.colAction}</th>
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
                        <tr key={rec.id} className="hover:bg-[var(--row-hover)] transition-colors">
                          <td className="py-3.5 px-4">
                            <Link
                              href={recordHref(rec.id)}
                              className="font-semibold text-[14px] hover:underline flex items-center gap-2.5 text-ink"
                              style={{ textDecoration: "none" }}
                            >
                              <span
                                className="avatar avatar-sm font-bold shrink-0"
                                style={{ background: avatarTone(name).bg, color: avatarTone(name).fg }}
                              >
                                {initials(name)}
                              </span>
                              <span>{name}</span>
                            </Link>
                          </td>
                          <td className="py-3.5 px-4 text-[14px] text-ink-soft">
                            {formatDisplayDate(visitDate)}
                          </td>
                          <td className="py-3.5 px-4 text-[14px] text-ink">
                            {month ?? "—"}
                          </td>
                          <td className="py-3.5 px-4 text-[14px] text-ink">
                            {weight !== undefined ? `${weight} kg` : "—"}
                          </td>
                          <td className="py-3.5 px-4 text-[14px]">
                            {iron === true ? (
                              <span className="badge badge-green">{t.values.yes}</span>
                            ) : iron === false ? (
                              <span className="badge badge-grey">{t.values.no}</span>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-[14px] text-ink-soft">
                            {nextVisit ? formatDisplayDate(nextVisit) : "—"}
                          </td>
                          <td className="py-3.5 px-4">
                            <InputModeTag mode={rec.input_mode} size="sm" />
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <Link
                              href={recordHref(rec.id)}
                              className="btn-ghost text-[13px] py-1 px-3"
                              style={{ textDecoration: "none" }}
                            >
                              {t.registerList.openBtn}
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards (< 768px) */}
            <ul className="md:hidden space-y-3" aria-label="Saved visit records">
              {filtered.map((rec) => {
                const name = rec.values?.woman_name ?? rec.beneficiary_name ?? "—";
                const visitDate = rec.values?.visit_date ?? rec.visit_date;
                const nextVisit = rec.values?.next_visit ?? rec.next_visit_date;

                return (
                  <li key={rec.id}>
                    <Link href={recordHref(rec.id)} style={{ textDecoration: "none" }}>
                      <div className="card card-hover p-4 flex items-start gap-3 min-w-0">
                        <div
                          className="avatar avatar-md font-bold shrink-0"
                          style={{ background: avatarTone(name).bg, color: avatarTone(name).fg }}
                        >
                          {initials(name)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
                            <h2 className="font-bold text-[16px] text-ink truncate min-w-0">
                              {name}
                            </h2>
                            <InputModeTag mode={rec.input_mode} size="sm" />
                          </div>
                          <p className="text-[13px] text-ink-soft">
                            {t.registers.visitLabel}: {formatDisplayDate(visitDate)}
                          </p>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {rec.values?.pregnancy_month && (
                              <span className="badge badge-teal">
                                {t.fields.pregnancy_month}: {rec.values.pregnancy_month}
                              </span>
                            )}
                            {rec.values?.weight_kg !== undefined && (
                              <span className="badge badge-grey">
                                {rec.values.weight_kg} kg
                              </span>
                            )}
                            {nextVisit && (
                              <span className="badge badge-amber">
                                {t.registers.nextVisitLabel}: {formatDisplayDate(nextVisit)}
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
