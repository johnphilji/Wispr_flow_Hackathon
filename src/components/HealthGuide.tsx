/**
 * HealthGuide – Words, danger signs and schemes, offline, by voice or typing. Shared by /sos and /citizen.
 * Danger signs are the ones in referralRules.ts (book and page). Reads no household data.
 */

"use client";

import React, { useState } from "react";
import { Volume2 } from "lucide-react";
import { decidesLine, reasonLabel, sourceLine } from "@/lib/clinical/copy";
import { RULES, type RuleId } from "@/lib/clinical/referralRules";
import { findTerms, GLOSSARY, meaning } from "@/lib/glossary";
import type { AppLang } from "@/lib/lang";
import { guideCopy, sosCopy } from "@/lib/sosCopy";
import { speak } from "@/lib/speak";
import { VoiceAnswerBar } from "./VoiceAnswerBar";

const URGENT = (Object.keys(RULES) as RuleId[]).filter((id) => RULES[id].level === "refer_now");
const DANGER = [
  { key: "mother", ids: URGENT.filter((id) => !id.startsWith("newborn")) },
  { key: "baby", ids: URGENT.filter((id) => id.startsWith("newborn")) },
] as const;

type Tab = "danger" | "words" | "schemes";

export function HealthGuide({ lang, first = "words", listen = false }: { lang: AppLang; first?: Tab; listen?: boolean }) {
  const c = sosCopy(lang);
  const g = guideCopy(lang);
  const said = lang === "hinglish" ? "hi" : lang; // the Hindi voice reads Devanagari best
  const [tab, setTab] = useState<Tab>(first);
  const [query, setQuery] = useState("");
  const [asked, setAsked] = useState(0);

  const hits = query ? findTerms(query).hits : [];
  const terms = hits.length ? hits : GLOSSARY.filter((t) => Boolean(t.scheme) === (tab === "schemes"));

  function ask(text: string) {
    setQuery(text);
    setAsked((n) => n + 1);
    const r = findTerms(text);
    if (r.exact) speak(meaning(r.hits[0], said), lang);
    else if (!r.hits.length) speak(sosCopy(said).none, lang);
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

      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-bg-deep p-1" role="group" aria-label={g.title}>
        {(["danger", "words", "schemes"] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={!query && tab === k}
            onClick={() => {
              setTab(k);
              setQuery("");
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
          {terms.some((t) => t.scheme) && <p className="text-[13.5px] text-ink-soft">{g.schemeNote}</p>}
        </>
      )}
    </section>
  );
}
