/** /registers/pregnancy – Pregnancy visits as one table: copy by hand, print, or take as CSV. */

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Download, Printer } from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { readingLabel, safetyCopy } from "@/lib/clinical/copy";
import { todayISO } from "@/lib/dates";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { listHouseholds } from "@/lib/households";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { useLocalData } from "@/lib/localData";
import { pregnancyRows, toCsv, type PregnancyRow } from "@/lib/pregnancyRegister";
import { listReferrals } from "@/lib/referrals";
import { recordHref } from "@/lib/routes";
import { listRecords } from "@/lib/storage";

export default function PregnancyRegisterPage() {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const c = safetyCopy(lang);
  const [rows, setRows] = useState<PregnancyRow[] | null>(null);
  const load = () => {
    seedDemoDataIfNeeded();
    setRows(pregnancyRows(listRecords(), listHouseholds(), listReferrals(), lang));
  };
  useLocalData(load);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  React.useEffect(load, [lang]);

  const columns: Array<[string, (r: PregnancyRow) => string]> = [
    [c.date.split(/ (?:aur|and|आणि|ಮತ್ತು) /)[0], (r) => r.visitDate],
    [c.person, (r) => (r.demo ? `${r.name} [${t.dashboard.demoBadge}]` : r.name)],
    [c.household, (r) => r.householdCode],
    [c.village, (r) => r.village],
    [readingLabel("age", lang), (r) => r.age],
    ["LMP", (r) => r.lmp],
    ["EDD", (r) => r.edd],
    ["ANC", (r) => r.stage],
    [`${readingLabel("weight", lang)} (kg)`, (r) => r.weight],
    ["BP", (r) => r.bp],
    ["Hb (g/dL)", (r) => r.hb],
    [c.iron, (r) => (r.iron === "yes" ? t.values.yes : r.iron === "no" ? t.values.no : "")],
    [c.reasons, (r) => r.signs],
    [c.slipTitle, (r) => r.referral],
    [c.nextVisit, (r) => r.nextVisit],
  ];

  function download() {
    const csv = toCsv(columns.map(([label]) => label), (rows ?? []).map((r) => columns.map(([, get]) => get(r))));
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `asha-saathi-pregnancy-${todayISO()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <AppShell>
      <TopBar title={c.registerTitle} showBack />
      <main className="page-content space-y-4">
        <div className="space-y-1">
          <h1 className="page-title">{c.registerTitle}</h1>
          <p className="text-[14px] text-ink-soft">{c.registerNote}</p>
        </div>
        {rows && rows.length > 0 ? (
          <>
            <div className="no-print flex flex-wrap gap-2.5">
              <button type="button" onClick={download} className="btn-accent gap-2 !min-h-[48px]">
                <Download size={17} aria-hidden="true" />
                {c.csv}
              </button>
              <button type="button" onClick={() => window.print()} className="btn-secondary gap-2 !min-h-[48px]">
                <Printer size={17} aria-hidden="true" />
                {c.print}
              </button>
            </div>
            <p className="no-print text-[12.5px] text-ink-soft">{c.shareNote}</p>
            {/* Phones: cards. The table is for larger screens and paper. */}
            <ul className="md:hidden no-print space-y-3 list-none p-0 m-0">
              {rows.map((r) => (
                <li key={r.id} className="card p-4 min-w-0">
                  <Link href={recordHref(r.id)} className="font-bold text-[16px] text-ink underline">{r.name || "—"}</Link>
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-1 mt-2 text-[13.5px]">
                    {columns.filter(([, get], i) => i !== 1 && get(r)).map(([label, get]) => (
                      <div key={label} className="min-w-0">
                        <dt className="text-ink-soft text-[12px]">{label}</dt>
                        <dd className="m-0 font-semibold text-ink break-words">{get(r)}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
            <div className="hidden md:block print:block register-print-area card p-0 overflow-x-auto">
              <table className="w-full text-[13px] text-left">
                <thead>
                  <tr>{columns.map(([label]) => <th key={label} className="p-2.5 border-b border-line font-semibold text-ink-soft">{label}</th>)}</tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className={r.urgent ? "bg-[var(--red-soft)]" : ""}>
                      {columns.map(([label, get]) => <td key={label} className="p-2.5 border-b border-line align-top text-ink">{get(r) || "—"}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : rows ? (
          <p className="card p-6 text-center text-ink-soft">{c.noVisits}</p>
        ) : null}
      </main>
    </AppShell>
  );
}
