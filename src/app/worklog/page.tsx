/**
 * /worklog – Entitlements Directory, ASHA Activity Diary, Incentive Log & Supervisor Export.
 * Explicitly informs the worker that the app does NOT submit claims to government portals.
 */

"use client";

import React, { useEffect, useState } from "react";
import { Download, NotebookPen, Plus, ShieldAlert } from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { KitStock } from "@/components/KitStock";
import { BottomSheet } from "@/components/ui";
import { kitCopy } from "@/lib/kitStock";
import { formatDisplayDate, todayISO } from "@/lib/dates";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { useLocalData } from "@/lib/localData";
import { SCHEME_DIRECTORY } from "@/lib/programmes";
import {
  buildMonthlyWorkSummary,
  createWorkEntry,
  listWorkEntries,
  updateWorkClaimStatus,
} from "@/lib/worklog";
import type { AshaWorkEntry, AshaWorkKind, ClaimStatus } from "@/lib/types";
import { useAppLang } from "@/lib/i18n";

export default function WorklogPage() {
  const [lang] = useAppLang();
  const [tab, setTab] = useState<AshaWorkKind | "schemes" | "kit">("diary");
  // "Meri kit dikhao" from the Voice Guide
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tab") === "kit") setTab("kit");
  }, []);
  const [entries, setEntries] = useState<AshaWorkEntry[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  const [kind, setKind] = useState<AshaWorkKind>("diary");
  const [date, setDate] = useState(todayISO());
  const [title, setTitle] = useState("");
  const [programme, setProgramme] = useState("Routine Fieldwork");
  const [schemeName, setSchemeName] = useState("");
  const [amount, setAmount] = useState("");
  const [claimStatus, setClaimStatus] = useState<ClaimStatus>("draft");
  const [notes, setNotes] = useState("");

  function refresh() {
    seedDemoDataIfNeeded();
    setEntries(listWorkEntries());
  }

  useLocalData(refresh);

  const month = todayISO().slice(0, 7);
  const summary = buildMonthlyWorkSummary(month);
  const visible = tab === "schemes" ? [] : entries.filter((e) => e.kind === tab);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    createWorkEntry({
      kind,
      date,
      title,
      programme,
      scheme_name: schemeName || undefined,
      incentive_amount_inr: amount ? Number(amount) : undefined,
      claim_status: kind === "incentive" ? claimStatus : undefined,
      notes,
    });
    setTitle("");
    setAmount("");
    setNotes("");
    setModalOpen(false);
    refresh();
  }

  function handleExportSummary() {
    const payload = {
      exported_at: new Date().toISOString(),
      disclaimer: "Personal ASHA work diary & local record – not an official government portal submission.",
      monthly_summary: summary,
      entries,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `asha-worklog-${month}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell>
      <TopBar title={lang === "en" ? "Diary & Schemes" : "ASHA Diary & Yojna"} showBack />

      <main className="page-content space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="page-title text-[24px] sm:text-[30px]">ASHA Diary, Incentives & Schemes</h1>
            <p className="text-[13.5px] text-ink-soft mt-1">
              Personal fieldwork log, verified NHM scheme guidance & monthly supervisor export.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleExportSummary} className="btn-secondary min-h-[44px]">
              <Download size={16} />
              <span>Supervisor Export</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setKind(tab === "schemes" ? "entitlement" : tab === "kit" ? "diary" : tab);
                setModalOpen(true);
              }}
              className="btn-accent min-h-[48px]"
            >
              <Plus size={17} />
              <span>Add Entry</span>
            </button>
          </div>
        </div>

        <div className="rounded-xl bg-[var(--amber-soft)] text-[var(--amber-dk)] p-3 text-[12.5px] flex items-start gap-2">
          <ShieldAlert size={16} className="shrink-0 mt-0.5" />
          <span>
            Informational only: ASHA Saathi does NOT submit incentive claims to government portals. Verify state-specific incentive norms with your ANM / block ASHA facilitator.
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="stat-tile">
            <div className="stat-label">Diary ({month})</div>
            <div className="stat-value mt-2">{summary.diaryCount}</div>
          </div>
          <div className="stat-tile">
            <div className="stat-label">Entitlement Help</div>
            <div className="stat-value mt-2">{summary.entitlementCount}</div>
          </div>
          <div className="stat-tile">
            <div className="stat-label">Incentive Logs</div>
            <div className="stat-value mt-2">{summary.incentiveCount}</div>
          </div>
          <div className="stat-tile">
            <div className="stat-label">Paid / Logged (₹)</div>
            <div className="stat-value mt-2">₹{summary.paidInr}/{summary.loggedInr}</div>
          </div>
        </div>

        <div className="seg" role="group" aria-label="Worklog sections">
          {(
            [
              ["diary", "Activity Diary"],
              ["incentive", "Incentive Log"],
              ["entitlement", "Entitlement Tracking"],
              ["schemes", "Govt Schemes Guide"],
              ["kit", kitCopy(lang).title],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-pressed={tab === id}
              className="seg-btn"
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "kit" ? (
          <KitStock lang={lang} />
        ) : tab === "schemes" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {SCHEME_DIRECTORY.map((sc) => (
              <div key={sc.id} className="card p-4 sm:p-5 space-y-2">
                <h2 className="font-bold text-[16px] text-ink">{sc.name}</h2>
                <p className="text-[13.5px] text-ink-soft leading-relaxed">{sc.summary}</p>
                <p className="text-[12px] text-ink-faint">Source: {sc.source}</p>
              </div>
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="card p-8 text-center space-y-2">
            <NotebookPen size={24} className="mx-auto text-ink-faint" />
            <p className="font-semibold text-ink">No entries here yet</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {visible.map((entry) => (
              <div key={entry.id} className="card p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-[15.5px] text-ink">{entry.title}</h2>
                    {entry.is_demo && <span className="badge badge-amber">Demo</span>}
                    {entry.claim_status && (
                      <span className={`badge ${entry.claim_status === "paid" ? "badge-green" : "badge-grey"}`}>
                        {entry.claim_status.replace(/_/g, " ")}
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] text-ink-soft mt-0.5">
                    {formatDisplayDate(entry.date)}
                    {entry.programme ? ` · ${entry.programme}` : ""}
                    {entry.incentive_amount_inr !== undefined ? ` · ₹${entry.incentive_amount_inr}` : ""}
                  </p>
                  {entry.notes && <p className="text-[13px] text-ink-soft mt-1">{entry.notes}</p>}
                </div>

                {entry.kind === "incentive" && (
                  <div className="flex flex-wrap gap-1.5">
                    {(["draft", "submitted", "verified_locally", "paid"] as ClaimStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          updateWorkClaimStatus(entry.id, st);
                          refresh();
                        }}
                        className={`rounded-full px-3 py-1.5 text-[12px] font-semibold border min-h-[36px] ${
                          entry.claim_status === st
                            ? "bg-primary text-[var(--brand-text)] border-primary"
                            : "bg-surface text-ink-soft border-line"
                        }`}
                      >
                        {st.replace(/_/g, " ")}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      <BottomSheet open={modalOpen} onClose={() => setModalOpen(false)} title="Add Worklog Entry">
        <form onSubmit={handleSave} className="space-y-3.5">
          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Category</span>
            <select className="input-field" value={kind} onChange={(e) => setKind(e.target.value as AshaWorkKind)}>
              <option value="diary">Activity Diary</option>
              <option value="incentive">Incentive Claim Log (Worker entered)</option>
              <option value="entitlement">Govt Scheme Assistance</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Title / Activity</span>
            <input className="input-field" value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="e.g. Institutional delivery JSY assistance" />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">Date</span>
              <input type="date" className="input-field" value={date} onChange={(e) => setDate(e.target.value)} required />
            </label>
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">Programme</span>
              <input className="input-field" value={programme} onChange={(e) => setProgramme(e.target.value)} />
            </label>
          </div>
          {kind === "incentive" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-[13px] font-semibold text-ink">Amount (₹, worker entered)</span>
                <input type="number" min={0} className="input-field" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </label>
              <label className="block space-y-1">
                <span className="text-[13px] font-semibold text-ink">Status</span>
                <select className="input-field" value={claimStatus} onChange={(e) => setClaimStatus(e.target.value as ClaimStatus)}>
                  <option value="draft">Draft</option>
                  <option value="submitted">Submitted locally / register</option>
                  <option value="verified_locally">Verified by facilitator</option>
                  <option value="paid">Paid</option>
                </select>
              </label>
            </div>
          )}
          {kind === "entitlement" && (
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">Scheme Name</span>
              <select className="input-field" value={schemeName} onChange={(e) => setSchemeName(e.target.value)}>
                <option value="">Select scheme...</option>
                {SCHEME_DIRECTORY.map((s) => (
                  <option key={s.id} value={s.name}>{s.name}</option>
                ))}
              </select>
            </label>
          )}
          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Notes</span>
            <textarea rows={2} className="input-field" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
          <button type="submit" className="btn-accent w-full min-h-[52px]">Save Entry</button>
        </form>
      </BottomSheet>
    </AppShell>
  );
}
