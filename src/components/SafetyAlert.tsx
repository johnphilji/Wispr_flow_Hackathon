/**
 * SafetyAlert – Shows as soon as a settled value or a danger sign crosses a printed referral limit:
 * what was said, why it matters, where that is written. The referral itself is made only when the
 * worker agrees, by touch or in the Voice Guide ("referral banao").
 */

"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, FileText, Info } from "lucide-react";
import { BottomSheet } from "@/components/ui";
import { ReferralSlip, SlipActions } from "@/components/ReferralSlip";
import { levelLabel, readingLabel, reasonText, safetyCopy, sourceLine, spokenAlert } from "@/lib/clinical/copy";
import { needsReferral, topLevel, type RuleId } from "@/lib/clinical/referralRules";
import { coveringReferral, saveReferral, type ReferralSubject } from "@/lib/clinical/slip";
import { useGuideActions } from "@/lib/guide/bus";
import { useAppLang } from "@/lib/i18n";
import { useLocalData } from "@/lib/localData";
import { referralSlipHref } from "@/lib/routes";
import { GLOSSARY, meaning } from "@/lib/glossary";
import { guideCopy } from "@/lib/sosCopy";
import { speak } from "@/lib/speak";
import type { ReferralRecord } from "@/lib/types";
import { getWorker, setWorker } from "@/lib/worker";

/** The measured thing, explained in plain words. Never the name of an illness for a high reading. */
const WORD: Partial<Record<RuleId, string>> = {
  high_bp: "BP", adult_high_bp: "BP", severe_anaemia: "Hb", anaemia: "Hb", newborn_cold: "Hypothermia", newborn_yellow: "Jaundice",
};

const SETTLE_MS = 900; // "hemoglobin 6" is often on its way to "6.8"

export function SafetyAlert({
  subject,
  aloud = false,
  quiet = true,
}: {
  subject: ReferralSubject;
  /** Say it once, when `quiet` (nobody is speaking into the microphone). */
  aloud?: boolean;
  quiet?: boolean;
}) {
  const router = useRouter();
  const [lang] = useAppLang();
  const c = safetyCopy(lang);
  const { hits, household, personName } = subject;
  const level = topLevel(hits);
  const refer = needsReferral(hits);
  const key = hits.map((h) => `${h.id}:${h.evidence}`).join("|");

  const [made, setMade] = useState<ReferralRecord | null>(null);
  const [sheet, setSheet] = useState<"closed" | "check" | "slip">("closed");
  const [worker, setWorkerState] = useState(getWorker);
  const [transport, setTransport] = useState(false);
  const [escort, setEscort] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const look = () => setMade(refer ? coveringReferral(household?.id, personName, hits) : null);
  useLocalData(look);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(look, [key, household?.id, personName]);

  const saidRef = useRef("");
  useEffect(() => {
    if (!aloud || !quiet || !refer || made || saidRef.current === key) return;
    const timer = setTimeout(() => {
      saidRef.current = key;
      speak(spokenAlert(hits, lang), lang);
    }, SETTLE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aloud, quiet, refer, made, key, lang]);

  // While dictating, the page follows the transcript: bring a new alert into view.
  const cardRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (aloud && refer) cardRef.current?.scrollIntoView?.({ block: "center" });
  }, [aloud, refer, key]);

  async function create(): Promise<boolean> {
    if (saving || made) return Boolean(made);
    setSaving(true);
    setFailed(false);
    try {
      setWorker(worker);
      setMade(await saveReferral(subject, lang, { ...worker, transport, escort }));
      setSheet("slip");
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      setSaving(false);
    }
  }

  useGuideActions({
    refer: refer && household && !made ? { summary: spokenAlert(hits, lang), create } : undefined,
  });

  const sources = useMemo(() => Array.from(new Set(hits.map((h) => sourceLine(h.id, lang)))), [hits, lang]);
  if (!level) return null;
  const words = GLOSSARY.filter((w) => hits.some((h) => WORD[h.id] === w.term));
  const Icon = level === "watch" ? Info : AlertTriangle;

  return (
    <section
      ref={cardRef}
      className="safety-alert animate-slide-up space-y-3 min-w-0"
      data-level={level}
      role={refer ? "alert" : "status"}
    >
      <div className="flex items-start gap-3 min-w-0">
        <Icon size={24} className={`shrink-0 mt-0.5 ${level === "refer_now" ? "text-[var(--red-dk)]" : level === "refer" ? "text-[var(--amber-dk)]" : "text-ink-soft"}`} aria-hidden="true" />
        <div className="min-w-0 flex-1 space-y-2">
          <p className="font-bold text-[20px] leading-tight text-ink">{levelLabel(level, lang)}</p>
          <ul className="space-y-1 list-none p-0 m-0">
            {hits.map((h) => (
              <li key={h.id} className="text-[16px] font-semibold text-ink break-words">
                {reasonText(h, lang)}
                {h.level !== level && <span className="font-normal text-[13px] text-ink-soft"> · {levelLabel(h.level, lang)}</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <details className="text-[13px] text-ink-soft">
        <summary className="cursor-pointer min-h-[32px] font-semibold">{guideCopy(lang).why}</summary>
        {words.map((w) => <p key={w.term} className="text-[15px] text-ink py-1"><b>{w.term}</b>: {meaning(w, lang)}</p>)}
        <p className="pt-1 font-semibold">{c.source}</p>
        <ul className="list-disc pl-5">{sources.map((s) => <li key={s}>{s}</li>)}</ul>
      </details>
      <p className="text-[13px] text-ink-soft">{c.decides}</p>

      {refer &&
        (made ? (
          <button type="button" onClick={() => setSheet("slip")} className="btn-secondary w-full gap-2 !min-h-[52px]">
            <FileText size={18} aria-hidden="true" />
            {c.made} · {c.seeSlip}
          </button>
        ) : (
          <button type="button" onClick={() => setSheet("check")} disabled={!household} className="btn-accent w-full gap-2 !min-h-[56px]">
            <FileText size={19} aria-hidden="true" />
            {household ? c.makeSlip : c.needHousehold}
          </button>
        ))}

      <BottomSheet
        open={sheet !== "closed"}
        onClose={() => setSheet("closed")}
        title={sheet === "slip" ? c.made : c.sheetTitle}
      >
        {sheet === "slip" && made ? (
          <div className="space-y-4">
            <ReferralSlip referral={made} household={household} />
            <SlipActions referral={made} household={household} onPrint={() => router.push(referralSlipHref(made.id))} />
            <button type="button" onClick={() => setSheet("closed")} className="btn-primary w-full !min-h-[52px]">{c.continueVisit}</button>
          </div>
        ) : sheet === "check" ? (
          <form
            className="space-y-3.5"
            onSubmit={(e) => {
              e.preventDefault();
              void create();
            }}
          >
            <div className="rounded-xl bg-bg-deep p-3 space-y-1.5">
              <p className="font-bold text-[16px] text-ink">{personName || household?.name}</p>
              <ul className="list-disc pl-5 text-[14px] text-ink">
                {hits.map((h) => <li key={h.id}>{reasonText(h, lang)}</li>)}
              </ul>
              <p className="text-[13px] text-ink-soft break-words">
                {subject.readings.map((r) => `${readingLabel(r.key, lang)}: ${r.value}`).join(" · ")}
              </p>
            </div>
            {([["facility", c.facility, "PHC"], ["name", c.workerName, ""], ["id", c.workerId, ""]] as const).map(([k, label, hint]) => (
              <label key={k} className="block space-y-1">
                <span className="text-[13px] font-semibold text-ink">{label}</span>
                <input className="input-field w-full" value={worker[k]} placeholder={hint} maxLength={80} onChange={(e) => setWorkerState({ ...worker, [k]: e.target.value })} />
              </label>
            ))}
            <div className="flex flex-wrap gap-x-5">
              <label className="flex items-center gap-2 min-h-[48px] text-[15px] text-ink">
                <input type="checkbox" className="w-5 h-5" checked={transport} onChange={(e) => setTransport(e.target.checked)} />
                {c.transport}
              </label>
              <label className="flex items-center gap-2 min-h-[48px] text-[15px] text-ink">
                <input type="checkbox" className="w-5 h-5" checked={escort} onChange={(e) => setEscort(e.target.checked)} />
                {c.escort}
              </label>
            </div>
            {failed && <p role="alert" className="text-[14px] text-[var(--red-dk)]">{c.failed}</p>}
            <button type="submit" disabled={saving} className="btn-accent w-full !min-h-[56px]">{c.save}</button>
          </form>
        ) : null}
      </BottomSheet>
    </section>
  );
}
