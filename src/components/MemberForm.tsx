/**
 * MemberForm – Add a family member, or correct one: by voice, typing, or from an ID card.
 * Without internet it never stops her; the member is saved and marked for a spelling check.
 */

"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, WifiOff } from "lucide-react";
import { IdScan } from "@/components/IdScan";
import { VoiceAnswerBar } from "@/components/VoiceAnswerBar";
import { ageFrom } from "@/lib/ai/idCard";
import { todayISO } from "@/lib/dates";
import { companionSaved } from "@/lib/db/localStore";
import { idCopy } from "@/lib/idCopy";
import { finishCheck, keepPhoto, scanKnownReady, scanReady } from "@/lib/idScans";
import type { AppLang } from "@/lib/lang";
import { createMember, updateMember } from "@/lib/members";
import { parseNameAge } from "@/lib/memberSpeech";
import { PROGRAMMES } from "@/lib/programmes";
import { useOnlineStatus } from "@/lib/pwa";
import type { ActivityModule, MemberProfile } from "@/lib/types";
import { useVillageMode } from "@/lib/villageMode";

export function MemberForm({ lang, householdId, member, onDone }: {
  lang: AppLang;
  householdId: string;
  /** Set when an existing member is being corrected. */
  member?: MemberProfile;
  onDone: () => void;
}) {
  const c = idCopy(lang);
  const village = useVillageMode();
  const online = useOnlineStatus() && !village;
  const [canScan, setCanScan] = useState(false);
  const [name, setName] = useState(member?.name ?? "");
  const [age, setAge] = useState(member?.age?.toString() ?? "");
  const [dob, setDob] = useState(member?.birth_date ?? "");
  const [sex, setSex] = useState<"F" | "M" | "Other">(member?.sex ?? "F");
  const [relation, setRelation] = useState(member?.relation ?? "");
  const [tag, setTag] = useState<ActivityModule>(member?.programme_tags?.[0] ?? "maternal");
  const [note, setNote] = useState(member?.vulnerability_notes ?? "");
  const [photo, setPhoto] = useState<string | null>(null);
  const [fromId, setFromId] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [answers, setAnswers] = useState(0);

  useEffect(() => {
    let live = true;
    if (!online) setCanScan(scanKnownReady());
    else void scanReady().then((ok) => live && setCanScan(ok));
    return () => {
      live = false;
    };
  }, [online]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (saving || !name.trim()) return;
    setSaving(true);
    setFailed(false);
    const years = ageFrom(dob || undefined, todayISO()) ?? (age ? Number(age) : undefined);
    const common = { name, age: years, sex, relation, birth_date: dob || undefined, programme_tags: [tag], vulnerability_notes: note };
    try {
      if (member) {
        updateMember(member.id, common);
        await finishCheck(member.id, fromId ? "verified_id" : "verified_manual");
      } else {
        const made = createMember({ household_id: householdId, ...common });
        await companionSaved();
        const status = photo ? "pending_photo" : fromId ? "verified_id" : online ? undefined : "pending_review";
        if (photo) await keepPhoto(made.id, photo);
        if (status) {
          updateMember(made.id, { check_status: status });
          await companionSaved();
        }
      }
      onDone();
    } catch {
      setFailed(true);
      setSaving(false);
    }
  }

  const field = (label: string, input: React.ReactNode) => (
    <label className="block space-y-1 min-w-0">
      <span className="text-[14px] font-semibold text-ink">{label}</span>
      {input}
    </label>
  );

  return (
    <div className="space-y-4">
      {!online && (
        <p role="status" className="flex items-start gap-2.5 rounded-2xl bg-[var(--amber-soft)] text-[var(--amber-dk)] p-3.5 text-[14.5px]">
          <WifiOff size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
          {c.offline}
        </p>
      )}
      {canScan && (
        <IdScan
          lang={lang}
          online={online}
          onRead={(p) => {
            setName(p.name);
            setAge(p.age?.toString() ?? "");
            setDob(p.birth_date ?? "");
            if (p.sex) setSex(p.sex);
            setPhoto(null);
            setFromId(true);
          }}
          onKeep={(image) => {
            setPhoto(image);
            setFromId(false);
          }}
        />
      )}
      {(fromId || photo) && (
        <p role="status" className="flex items-center gap-2 text-[14.5px] font-semibold text-[var(--green-dk)]">
          <CheckCircle2 size={18} className="shrink-0" aria-hidden="true" />
          {fromId ? c.filled : c.photoKept}
        </p>
      )}
      <VoiceAnswerBar
        lang={lang}
        answerKey={String(answers)}
        placeholder={c.say}
        inputLabel={c.sayLabel}
        onAnswer={(text) => {
          const said = parseNameAge(text);
          if (said.name) setName(said.name);
          if (said.age !== undefined) {
            setAge(String(said.age));
            setDob("");
          }
          setFromId(false);
          setAnswers((n) => n + 1);
        }}
      />
      <form onSubmit={(e) => void save(e)} className="space-y-3.5">
        {field(c.name, <input className="input-field" value={name} maxLength={80} required onChange={(e) => { setName(e.target.value); setFromId(false); }} />)}
        <div className="grid grid-cols-2 gap-3">
          {field(c.age, <input type="number" inputMode="numeric" min={0} max={120} className="input-field" value={age} onChange={(e) => { setAge(e.target.value); setDob(""); setFromId(false); }} />)}
          {field(c.sex, (
            <select className="input-field" value={sex} onChange={(e) => setSex(e.target.value as typeof sex)}>
              <option value="F">{c.female}</option>
              <option value="M">{c.male}</option>
              <option value="Other">{c.other}</option>
            </select>
          ))}
        </div>
        {field(c.dob, (
          <input type="date" max={todayISO()} className="input-field" value={dob} onChange={(e) => {
            setDob(e.target.value);
            setAge(ageFrom(e.target.value || undefined, todayISO())?.toString() ?? age);
            setFromId(false);
          }} />
        ))}
        {field(c.relation, <input className="input-field" value={relation} maxLength={60} onChange={(e) => setRelation(e.target.value)} />)}
        {field(c.programme, (
          <select className="input-field" value={tag} onChange={(e) => setTag(e.target.value as ActivityModule)}>
            {PROGRAMMES.map((p) => <option key={p.module} value={p.module}>{p.label[lang]}</option>)}
          </select>
        ))}
        {field(c.note, <input className="input-field" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />)}
        {failed && <p role="alert" className="text-[14.5px] text-[var(--red-dk)]">{c.saveFailed}</p>}
        <button type="submit" disabled={saving} className="btn-accent w-full !min-h-[56px]">{c.save}</button>
      </form>
    </div>
  );
}
