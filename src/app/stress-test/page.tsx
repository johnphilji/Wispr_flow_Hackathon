/**
 * /stress-test – Runs the likely tricky phrases through the real visit engine and shows expected
 * against actual. Nothing here is saved, and nothing here is live voice.
 */

"use client";

import React, { useEffect, useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { getTranslations, useAppLang, type Translations } from "@/lib/i18n";
import { formatDisplayDate, todayISO } from "@/lib/dates";
import type { LiveField } from "@/lib/live/types";
import type { FieldKey } from "@/lib/types";
import {
  recordedFields,
  runScenario,
  runSteps,
  STRESS_SCENARIOS,
  type StressExpectation,
  type StressResult,
} from "@/lib/stressScenarios";

function fieldName(field: LiveField, t: Translations): string {
  return field === "last_visit_date" ? t.finale.cont.previous : t.fields[field as FieldKey];
}

function show(value: unknown, t: Translations): string {
  if (value === "not_recorded") return t.statuses.not_recorded;
  if (typeof value === "boolean") return value ? t.values.yes : t.values.no;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return formatDisplayDate(value);
  return String(value);
}

function fieldsText(fields: StressExpectation["fields"], t: Translations): string {
  const parts = Object.entries(fields).map(([k, v]) => `${fieldName(k as LiveField, t)}: ${show(v, t)}`);
  return parts.join(", ") || t.finale.stress.none;
}

function correctionsText(list: StressExpectation["corrections"], t: Translations): string {
  return (
    list.map((c) => `${fieldName(c.field, t)}: ${show(c.from, t)} → ${show(c.to, t)}`).join(", ") ||
    t.finale.stress.none
  );
}

export default function StressTestPage() {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const s = t.finale.stress;
  const [today, setToday] = useState("");
  const [results, setResults] = useState<Record<string, StressResult>>({});
  const [own, setOwn] = useState("");

  useEffect(() => setToday(todayISO()), []);

  const run = (ids: string[]) =>
    setResults((prev) => {
      const next = { ...prev };
      for (const sc of STRESS_SCENARIOS) if (ids.includes(sc.id)) next[sc.id] = runScenario(sc, today);
      return next;
    });

  const ran = Object.values(results);
  const passed = ran.filter((r) => r.pass).length;
  const ownState = own.trim() && today ? runSteps([{ kind: "final", text: own }], today) : null;

  return (
    <AppShell>
      <TopBar title={s.title} showBack />
      <main className="page-content space-y-5">
        <header className="space-y-1">
          <h1 className="page-title">{s.title}</h1>
          <p className="text-[15px] text-ink-soft max-w-2xl">{s.intro}</p>
        </header>

        <div className="rounded-xl bg-[var(--amber-soft)] text-[var(--amber-dk)] p-3.5 space-y-1 text-[14px]">
          <p className="font-bold">{s.banner}</p>
          <p>{s.limit}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            className="btn-accent gap-2"
            disabled={!today}
            onClick={() => run(STRESS_SCENARIOS.map((sc) => sc.id))}
          >
            <Play size={17} aria-hidden="true" />
            <span>{s.runAll}</span>
          </button>
          <button
            type="button"
            className="btn-secondary gap-2"
            disabled={!ran.length && !own}
            onClick={() => {
              setResults({});
              setOwn("");
            }}
          >
            <RotateCcw size={16} aria-hidden="true" />
            <span>{s.reset}</span>
          </button>
          <p role="status" className="text-[15px] font-bold text-ink">
            {ran.length > 0 && s.summary(passed, ran.length)}
          </p>
        </div>

        <section className="card p-4 space-y-3" aria-label={s.tryTitle}>
          <label htmlFor="own-sentence" className="block font-bold text-[16px] text-ink">
            {s.tryTitle}
          </label>
          <input
            id="own-sentence"
            className="input-field w-full"
            value={own}
            onChange={(e) => setOwn(e.target.value)}
            placeholder={s.tryPlaceholder}
          />
          {ownState && (
            <dl className="stress-grid" aria-live="polite">
              <dt>{s.fields}</dt>
              <dd>
                {Object.keys(recordedFields(ownState)).length
                  ? fieldsText(recordedFields(ownState), t)
                  : s.tryEmpty}
              </dd>
              <dt>{s.corrections}</dt>
              <dd>
                {correctionsText(
                  ownState.corrections as unknown as StressExpectation["corrections"],
                  t
                )}
              </dd>
              <dt>{s.ambiguity}</dt>
              <dd>{ownState.ambiguities.map((a) => a.question).join(" ") || s.none}</dd>
            </dl>
          )}
        </section>

        <ol className="space-y-3.5">
          {STRESS_SCENARIOS.map((sc, i) => {
            const want = today ? sc.expect(today) : null;
            const got = results[sc.id];
            const rows = want
              ? ([
                  [s.fields, fieldsText(want.fields, t), got && fieldsText(got.fields, t), got?.passed.fields],
                  [
                    s.corrections,
                    correctionsText(want.corrections, t),
                    got && correctionsText(got.corrections, t),
                    got?.passed.corrections,
                  ],
                  [
                    s.ambiguity,
                    want.questions ? s.asks : s.none,
                    got && (got.questions ? `${s.asks}: ${got.questionTexts.join(" ")}` : s.none),
                    got?.passed.questions,
                  ],
                ] as const)
              : [];
            return (
              <li key={sc.id} className="card p-4 space-y-3 min-w-0" data-scenario={sc.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-[16px] text-ink min-w-0">
                    {i + 1}. {sc.title[lang === "kn" ? "en" : lang === "hinglish" ? "hi" : lang]}
                  </h2>
                  <div className="flex items-center gap-2">
                    <span className={`stress-verdict ${got ? (got.pass ? "is-pass" : "is-fail") : ""}`}>
                      {got ? (got.pass ? s.pass : s.fail) : s.notRun}
                    </span>
                    <button
                      type="button"
                      className="btn-secondary !min-h-[44px]"
                      disabled={!today}
                      onClick={() => run([sc.id])}
                      aria-label={`${s.run}: ${sc.title[lang === "kn" ? "en" : lang === "hinglish" ? "hi" : lang]}`}
                    >
                      {s.run}
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-[13px] font-semibold text-ink-soft">{s.input}</p>
                  <ul className="space-y-1 mt-1">
                    {sc.steps.map((step, n) => (
                      <li key={n} className="text-[15px] text-ink break-words">
                        {step.kind === "edit" ? (
                          <>
                            {s.manual}: {fieldName(step.field, t)} → {show(step.value, t)}
                          </>
                        ) : (
                          <>
                            <code className="text-[12px] text-ink-soft">{step.kind}</code>{" "}
                            &ldquo;{step.text}&rdquo;
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="stress-table" role="table" aria-label={sc.title[lang === "kn" ? "en" : lang === "hinglish" ? "hi" : lang]}>
                  <div role="row" className="stress-head">
                    <span role="columnheader" />
                    <span role="columnheader">{s.expected}</span>
                    <span role="columnheader">{s.actual}</span>
                  </div>
                  {rows.map(([label, expected, actual, ok]) => (
                    <div role="row" key={label}>
                      <span role="rowheader">{label}</span>
                      <span role="cell" data-label={s.expected}>
                        {expected}
                      </span>
                      <span role="cell" data-label={s.actual} className={ok === false ? "is-fail" : ""}>
                        {actual ?? "—"}
                      </span>
                    </div>
                  ))}
                </div>
              </li>
            );
          })}
        </ol>
      </main>
    </AppShell>
  );
}
