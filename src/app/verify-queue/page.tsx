/** /verify-queue – Members added without internet: compare with the card, correct, or confirm. */

"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { MemberForm } from "@/components/MemberForm";
import { BottomSheet } from "@/components/ui";
import type { IdPerson } from "@/lib/ai/idCard";
import { formatDisplayDate } from "@/lib/dates";
import { getHousehold } from "@/lib/households";
import { useAppLang } from "@/lib/i18n";
import { idCopy } from "@/lib/idCopy";
import { eraseOldPhotos, finishCheck, getPhoto, membersToCheck, readCard } from "@/lib/idScans";
import { useLocalData } from "@/lib/localData";
import { useOnlineStatus } from "@/lib/pwa";
import type { MemberProfile } from "@/lib/types";
import { useVillageMode } from "@/lib/villageMode";

export default function VerifyQueuePage() {
  const [lang] = useAppLang();
  const c = idCopy(lang);
  const village = useVillageMode();
  const online = useOnlineStatus() && !village;
  const [list, setList] = useState<MemberProfile[] | null>(null);
  const [found, setFound] = useState<Record<string, IdPerson | "busy" | "failed">>({});
  const [editing, setEditing] = useState<MemberProfile | null>(null);
  const [failed, setFailed] = useState(false);
  const refresh = () => setList(membersToCheck());
  useLocalData(refresh);
  useEffect(() => void eraseOldPhotos().catch(() => {}), []);

  async function read(m: MemberProfile) {
    setFound((f) => ({ ...f, [m.id]: "busy" }));
    const image = await getPhoto(m.id).catch(() => null);
    const person = image ? await readCard(image) : null;
    setFound((f) => ({ ...f, [m.id]: person ?? "failed" }));
  }
  async function finish(m: MemberProfile, how: "verified_id" | "verified_manual", person?: IdPerson) {
    setFailed(false);
    try {
      await finishCheck(m.id, how, person);
      refresh();
    } catch {
      setFailed(true);
    }
  }
  const line = (p: { age?: number; birth_date?: string; sex?: string }) =>
    [p.age !== undefined ? `${p.age} ${c.years}` : "", p.birth_date ? formatDisplayDate(p.birth_date) : "", p.sex === "F" ? c.female : p.sex === "M" ? c.male : p.sex ? c.other : ""]
      .filter(Boolean)
      .join(" · ");

  return (
    <AppShell>
      <TopBar title={c.queue} showBack />
      <main className="page-content space-y-4 max-w-[720px]">
        <div>
          <h1 className="page-title">{c.queue}</h1>
          <p className="text-[15px] text-ink-soft">{c.queueHint}</p>
        </div>
        {failed && <p role="alert" className="card p-4 text-[15px] text-[var(--red-dk)]">{c.saveFailed}</p>}
        {list?.length === 0 && (
          <p className="card p-6 flex items-center gap-3 text-[16px] font-semibold">
            <CheckCircle2 size={22} className="shrink-0 text-[var(--green-dk)]" aria-hidden="true" />
            {c.empty}
          </p>
        )}
        {list?.map((m) => {
          const r = found[m.id];
          const person = typeof r === "object" ? r : null;
          return (
            <section key={m.id} aria-label={m.name} className="card p-4 sm:p-5 space-y-3 min-w-0">
              <div className={`grid gap-3 ${person ? "min-[480px]:grid-cols-2" : ""}`}>
                <div className="min-w-0">
                  {person && <p className="text-[13px] text-ink-soft">{c.saved}</p>}
                  <p className="text-[19px] font-bold break-words">{m.name}</p>
                  <p className="text-[14px] text-ink-soft break-words">{[line(m), getHousehold(m.household_id)?.name].filter(Boolean).join(" · ")}</p>
                </div>
                {person && (
                  <div className="min-w-0 rounded-xl bg-[var(--mint)] text-[var(--accent-text)] p-3 -m-1">
                    <p className="text-[13px]">{c.found}</p>
                    <p className="text-[19px] font-bold break-words">{person.name}</p>
                    <p className="text-[14px]">{line(person)}</p>
                  </div>
                )}
              </div>
              {r === "failed" && <p role="alert" className="text-[14.5px] text-[var(--amber-dk)]">{c.readFailed}</p>}
              <div className="flex flex-col min-[480px]:flex-row flex-wrap gap-2">
                {person ? (
                  <button type="button" onClick={() => void finish(m, "verified_id", person)} className="btn-accent !min-h-[52px] flex-1">{c.accept}</button>
                ) : m.check_status === "pending_photo" && r !== "failed" ? (
                  <button type="button" disabled={!online || r === "busy"} onClick={() => void read(m)} className="btn-accent !min-h-[52px] flex-1">
                    {r === "busy" ? c.reading : c.readNow}
                  </button>
                ) : null}
                <button type="button" onClick={() => void finish(m, "verified_manual")} className="btn-secondary !min-h-[52px] flex-1">{person ? c.keepMine : c.correct}</button>
                <button type="button" onClick={() => setEditing(m)} className="btn-ghost !min-h-[52px]">{c.edit}</button>
              </div>
              {m.check_status === "pending_photo" && !online && <p className="text-[14px] text-ink-soft">{c.needNet}</p>}
            </section>
          );
        })}
      </main>
      <BottomSheet open={editing !== null} onClose={() => setEditing(null)} title={c.edit}>
        {editing && <MemberForm key={editing.id} lang={lang} householdId={editing.household_id} member={editing} onDone={() => { setEditing(null); refresh(); }} />}
      </BottomSheet>
    </AppShell>
  );
}
