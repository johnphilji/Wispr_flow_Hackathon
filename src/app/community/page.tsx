/**
 * /community – VHSND/UHSND sessions, VHSNC/MAS/JAS meetings, campaigns,
 * community health action items, and village resource / unreached pocket notes.
 */

"use client";

import React, { useState } from "react";
import { CalendarDays, CheckSquare, MapPin, Plus, Square } from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { BottomSheet } from "@/components/ui";
import { formatDisplayDate, todayISO } from "@/lib/dates";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { useLocalData } from "@/lib/localData";
import { createCommunityEvent, listCommunityEvents, toggleCommunityActionItem } from "@/lib/community";
import type { CommunityEventKind, CommunityEventRecord } from "@/lib/types";
import { useAppLang } from "@/lib/i18n";

const KIND_LABELS: Record<CommunityEventKind, string> = {
  vhsnd: "VHSND",
  uhsnd: "UHSND",
  vhsnc: "VHSNC Meeting",
  mas: "MAS Meeting",
  jas: "JAS Meeting",
  campaign: "Health Campaign",
  resource_map: "Resource / Unreached Map",
};

export default function CommunityPage() {
  const [lang] = useAppLang();
  const [events, setEvents] = useState<CommunityEventRecord[]>([]);
  const [kindFilter, setKindFilter] = useState<CommunityEventKind | "all">("all");
  const [modalOpen, setModalOpen] = useState(false);

  const [kind, setKind] = useState<CommunityEventKind>("vhsnd");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayISO());
  const [location, setLocation] = useState("");
  const [attendance, setAttendance] = useState("");
  const [notes, setNotes] = useState("");
  const [issue, setIssue] = useState("");
  const [actionText, setActionText] = useState("");
  const [actionOwner, setActionOwner] = useState("ASHA & AWW");
  const [unreachedNotes, setUnreachedNotes] = useState("");

  function refresh() {
    seedDemoDataIfNeeded();
    setEvents(listCommunityEvents());
  }

  useLocalData(refresh);

  const visible = kindFilter === "all" ? events : events.filter((e) => e.kind === kindFilter);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !location.trim()) return;
    createCommunityEvent({
      kind,
      title,
      date,
      location,
      attendance_count: attendance ? Number(attendance) : undefined,
      notes,
      issues_identified: issue.trim() ? [issue.trim()] : undefined,
      action_items: actionText.trim()
        ? [{ text: actionText.trim(), responsible: actionOwner.trim() || "ASHA", due_date: date, done: false }]
        : undefined,
      unreached_notes: unreachedNotes,
    });
    setTitle("");
    setLocation("");
    setAttendance("");
    setNotes("");
    setIssue("");
    setActionText("");
    setUnreachedNotes("");
    setModalOpen(false);
    refresh();
  }

  return (
    <AppShell>
      <TopBar title={lang === "en" ? "Community Activities" : "Samudayik Karyakram"} showBack />

      <main className="page-content space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="page-title text-[24px] sm:text-[30px]">
              {lang === "en" ? "Community & VHSND / VHSNC" : "VHSND, Meetings & Village Map"}
            </h1>
            <p className="text-[13.5px] text-ink-soft mt-1">
              Organise VHSND/UHSND sessions, VHSNC/MAS/JAS action items, sanitation/health campaigns & unreached households.
            </p>
          </div>
          <button type="button" onClick={() => setModalOpen(true)} className="btn-accent min-h-[48px]">
            <Plus size={17} />
            <span>Add Activity</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["all", "vhsnd", "uhsnd", "vhsnc", "mas", "jas", "campaign", "resource_map"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKindFilter(k)}
              aria-pressed={kindFilter === k}
              className={`rounded-full px-3.5 py-2 min-h-[40px] text-[13px] font-semibold border transition-colors ${
                kindFilter === k
                  ? "bg-primary text-[var(--brand-text)] border-primary"
                  : "bg-surface text-ink-soft border-line hover:text-ink"
              }`}
            >
              {k === "all" ? "All" : KIND_LABELS[k]}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="card p-8 text-center space-y-2">
            <CalendarDays size={24} className="mx-auto text-ink-faint" />
            <p className="font-semibold text-ink">No community records yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {visible.map((ev) => (
              <div key={ev.id} className="card p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="badge badge-teal">{KIND_LABELS[ev.kind]}</span>
                      {ev.is_demo && <span className="badge badge-amber">Demo</span>}
                    </div>
                    <h2 className="font-bold text-[16px] text-ink mt-1.5">{ev.title}</h2>
                    <p className="text-[13px] text-ink-soft flex flex-wrap items-center gap-x-2 mt-0.5">
                      <span>{formatDisplayDate(ev.date)}</span>
                      <span className="inline-flex items-center gap-1">· <MapPin size={12} /> {ev.location}</span>
                      {ev.attendance_count !== undefined && <span>· {ev.attendance_count} attended</span>}
                    </p>
                  </div>
                </div>

                {ev.notes && <p className="text-[14px] text-ink-soft">{ev.notes}</p>}

                {ev.issues_identified && ev.issues_identified.length > 0 && (
                  <p className="text-[13px] text-ink">
                    <strong className="font-semibold">Issues:</strong> {ev.issues_identified.join("; ")}
                  </p>
                )}

                {ev.action_items && ev.action_items.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {ev.action_items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          toggleCommunityActionItem(ev.id, item.id);
                          refresh();
                        }}
                        className="w-full text-left flex items-center gap-2.5 rounded-xl border border-line bg-bg-deep/60 px-3 py-2 min-h-[44px]"
                      >
                        {item.done ? <CheckSquare size={17} className="text-[var(--green-dk)] shrink-0" /> : <Square size={17} className="text-ink-soft shrink-0" />}
                        <span className={`text-[13.5px] flex-1 ${item.done ? "line-through text-ink-soft" : "text-ink"}`}>
                          {item.text} <span className="text-ink-soft">({item.responsible})</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {ev.unreached_notes && (
                  <p className="text-[12.5px] text-[var(--amber-dk)] bg-[var(--amber-soft)] rounded-xl px-3 py-2">
                    Unreached / Resource note: {ev.unreached_notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      <BottomSheet open={modalOpen} onClose={() => setModalOpen(false)} title="Log Community Activity">
        <form onSubmit={handleAdd} className="space-y-3.5">
          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Activity Type</span>
            <select className="input-field" value={kind} onChange={(e) => setKind(e.target.value as CommunityEventKind)}>
              {(Object.keys(KIND_LABELS) as CommunityEventKind[]).map((k) => (
                <option key={k} value={k}>{KIND_LABELS[k]}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Title</span>
            <input className="input-field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Monthly VHSND at Anganwadi 2" required />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">Date</span>
              <input type="date" className="input-field" value={date} onChange={(e) => setDate(e.target.value)} required />
            </label>
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">Attendance Count</span>
              <input type="number" min={0} className="input-field" value={attendance} onChange={(e) => setAttendance(e.target.value)} />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Location / Site</span>
            <input className="input-field" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Ward 3 AWC / SHC-AAM" required />
          </label>
          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Community issue identified</span>
            <input className="input-field" value={issue} onChange={(e) => setIssue(e.target.value)} placeholder="e.g. Drains blocked near east lane" />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">Action item</span>
              <input className="input-field" value={actionText} onChange={(e) => setActionText(e.target.value)} placeholder="Follow-up action..." />
            </label>
            <label className="block space-y-1">
              <span className="text-[13px] font-semibold text-ink">Responsible person</span>
              <input className="input-field" value={actionOwner} onChange={(e) => setActionOwner(e.target.value)} />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Unreached households / resources note</span>
            <input className="input-field" value={unreachedNotes} onChange={(e) => setUnreachedNotes(e.target.value)} placeholder="e.g. Brick-kiln seasonal families near pond" />
          </label>
          <label className="block space-y-1">
            <span className="text-[13px] font-semibold text-ink">Notes</span>
            <textarea rows={2} className="input-field" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
          <button type="submit" className="btn-accent w-full min-h-[52px]">Save Community Record</button>
        </form>
      </BottomSheet>
    </AppShell>
  );
}
