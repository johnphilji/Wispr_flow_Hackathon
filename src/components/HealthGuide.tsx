/**
 * HealthGuide – Words, danger signs and schemes, offline, by voice or typing. Shared by /sos and /citizen.
 * Danger signs are the ones in referralRules.ts (book and page). Reads no household data.
 */

"use client";

import React, { useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import { decidesLine, reasonLabel, sourceLine } from "@/lib/clinical/copy";
import { RULES, type RuleId } from "@/lib/clinical/referralRules";
import { findTerms, GLOSSARY, meaning, type GlossaryTerm } from "@/lib/glossary";
import { aiCopy, aiReady, askOnline } from "@/lib/ai/ask";
import type { AiAnswer } from "@/lib/ai/answer";
import type { AppLang } from "@/lib/lang";
import { guideCopy, sosCopy } from "@/lib/sosCopy";
import { speak } from "@/lib/speak";
import { VoiceAnswerBar } from "./VoiceAnswerBar";

const URGENT = (Object.keys(RULES) as RuleId[]).filter((id) => RULES[id].level === "refer_now");
const DANGER = [
  { key: "mother", ids: URGENT.filter((id) => !id.startsWith("newborn")) },
  { key: "baby", ids: URGENT.filter((id) => id.startsWith("newborn")) },
] as const;

type Tab = "danger" | "words" | "kit" | "schemes";
const tabOf = (t: GlossaryTerm): Tab => (t.scheme ? "schemes" : t.kit ? "kit" : "words");

export function HealthGuide({ lang, first = "words", listen = false }: { lang: AppLang; first?: Tab; listen?: boolean }) {
  const c = sosCopy(lang);
  const g = guideCopy(lang);
  const said = lang === "hinglish" ? "hi" : lang; // the Hindi voice reads Devanagari best
  const [tab, setTab] = useState<Tab>(first);
  const [query, setQuery] = useState("");
  const [asked, setAsked] = useState(0);
  const a = aiCopy(lang);
  const [online, setOnline] = useState<"no" | "offer" | "asking" | "failed" | AiAnswer>("no");
  const askedRef = useRef(0); // an answer to an older question is dropped

  const hits = query ? findTerms(query).hits : [];
  const terms = hits.length ? hits : GLOSSARY.filter((t) => tabOf(t) === tab);

  function ask(text: string) {
    setQuery(text);
    setAsked((n) => n + 1);
    setOnline("no");
    const turn = ++askedRef.current;
    const r = findTerms(text);
    if (r.exact) speak(meaning(r.hits[0], said), lang);
    else if (!r.hits.length) {
      speak(sosCopy(said).none, lang);
      void aiReady().then((ok) => ok && turn === askedRef.current && setOnline("offer"));
    }
  }

  /** Only on her tap, under the line that says where the question goes. */
  async function goOnline() {
    const turn = askedRef.current;
    setOnline("asking");
    const answer = await askOnline(query, lang);
    if (turn !== askedRef.current) return;
    setOnline(answer ?? "failed");
    if (answer) speak(answer.spoken, lang);
  }

  const listenBtn = (label: string, text: string) => (
    <button type="button" onClick={() => speak(text, lang)} aria-label={`${c.listen}: ${label}`} className="btn-ghost shrink-0 min-h-[48px] min-w-[48px] justify-center">
      <Volume2 size={19} aria-hidden="true" />
    </button>
  );

  return (
    <section className="card p-4 sm:p-5 space-y-3 min-w-0">
      <div>
        <h2 className="text-[18px] font-bold">{g.title}</h2>
        <p className="text-[13.5px] text-ink-soft">{c.glossaryHint}</p>
      </div>
      <VoiceAnswerBar lang={lang} answerKey={String(asked)} onAnswer={ask} placeholder={c.ask} inputLabel={c.ask} />
      {query && !hits.length && <p role="status" className="text-[15px]">“{query}” · {c.none}</p>}
      {query && !hits.length && online !== "no" && (
        <div className="rounded-2xl bg-bg-deep p-4 space-y-2" aria-live="polite">
          {online === "offer" ? (
            <>
              <p className="text-[15px]">{a.offer}</p>
              <button type="button" onClick={() => void goOnline()} className="btn-primary w-full !min-h-[48px]">{a.ask}</button>
            </>
          ) : typeof online === "string" ? (
            <p className="text-[15px]">{online === "asking" ? a.wait : a.failed}</p>
          ) : (
            <>
              <p className="text-[16px] leading-relaxed break-words">{online.reply}</p>
              <p className="text-[13px] text-ink-soft">{a.tag}</p>
            </>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 min-[440px]:grid-cols-4 gap-1 rounded-2xl bg-bg-deep p-1" role="group" aria-label={g.title}>
        {(["danger", "words", "kit", "schemes"] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={!query && tab === k}
            onClick={() => {
              setTab(k);
              setQuery("");
              setOnline("no");
              askedRef.current++;
            }}
            className={`min-h-[48px] min-w-0 px-1 rounded-xl text-[14px] font-semibold leading-tight ${!query && tab === k ? "bg-[var(--brand)] text-[var(--brand-text)]" : "text-ink-soft"}`}
          >
            {g.tabs[k]}
          </button>
        ))}
      </div>

      {tab === "danger" && !hits.length ? (
        <div className="space-y-4">
          <p className="text-[15px] font-semibold text-[var(--red-dk)]">{g.goNow}</p>
          {DANGER.map(({ key, ids }) => (
            <div key={key}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[16px] font-bold">{g[key]}</h3>
                {listen && listenBtn(g[key], `${ids.map((id) => reasonLabel(id, lang)).join(". ")}. ${g.goNow}`)}
              </div>
              <ul className="divide-y divide-[var(--border)]">
                {ids.map((id) => (
                  <li key={id} className="py-2.5">
                    <p className="text-[16px] font-semibold">{reasonLabel(id, lang)}</p>
                    <p className="text-[12.5px] text-ink-soft">{sourceLine(id, lang)}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="text-[13.5px] text-ink-soft">{decidesLine(lang)}</p>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-[var(--border)]">
            {terms.map((t) => (
              <li key={t.term} className="flex items-start gap-3 py-3 min-w-0">
                <div className="flex-1 min-w-0">
                  <p className="text-[16px] font-bold break-words">
                    {t.term} <span className="text-[13.5px] font-normal text-ink-soft">{t.full}</span>
                  </p>
                  <p className="text-[15px] leading-relaxed">{meaning(t, lang)}</p>
                </div>
                {(listen || query) && listenBtn(t.term, meaning(t, said))}
              </li>
            ))}
          </ul>
          {terms.some((t) => t.kit) && <p className="text-[13.5px] text-ink-soft">{g.kitNote}</p>}
          {terms.some((t) => t.scheme) && <p className="text-[13.5px] text-ink-soft">{g.schemeNote}</p>}
        </>
      )}
    </section>
  );
}
