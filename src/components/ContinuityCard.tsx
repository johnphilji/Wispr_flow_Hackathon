/**
 * ContinuityCard – last visit, this visit, what is next, side by side.
 * Every value shows where it came from; changes are stated, never judged.
 */

"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Check, Circle, Plus, X } from "lucide-react";
import type { Continuity, ContinuityChange } from "@/lib/continuity";
import type { FieldKey, FollowUpAction } from "@/lib/types";
import { formatDisplayDate } from "@/lib/dates";
import { getTranslations, useAppLang, type Translations } from "@/lib/i18n";
import { titleIn } from "@/lib/uiWords";
import { recordHref } from "@/lib/routes";
import { InputModeTag } from "./InputModeTag";

function formatValue(key: FieldKey, value: unknown, t: Translations): string {
  if (value === undefined || value === null || value === "") return "—";
  if (typeof value === "boolean") return value ? t.values.yes : t.values.no;
  if (key === "weight_kg") return `${value} kg`;
  if (key === "hemoglobin") return `${value} g/dL`;
  return String(value);
}

function Heard({ phrase, t }: { phrase?: string; t: Translations }) {
  if (!phrase) return null;
  return (
    <p className="cont-heard">
      {t.finale.cont.heard}: &ldquo;{phrase}&rdquo;
    </p>
  );
}

function ChangeRow({ item, kind, t }: { item: ContinuityChange; kind: "changed" | "newly" | "unchanged"; t: Translations }) {
  const c = t.finale.cont;
  return (
    <li className="cont-row" data-kind={kind}>
      <div className="min-w-0">
        <p className="cont-field">{t.fields[item.key]}</p>
        <p className="cont-value">
          {kind === "changed" && (
            <>
              <span className="text-ink-soft font-medium">{formatValue(item.key, item.previous, t)}</span>
              <ArrowRight size={14} aria-label="→" className="inline mx-1.5 align-[-2px]" />
            </>
          )}
          {formatValue(item.key, item.value, t)}
          {item.delta !== undefined && (
            <span className="text-ink-soft font-medium">
              {" "}
              ({item.delta > 0 ? "+" : ""}
              {item.delta})
            </span>
          )}
        </p>
        <Heard phrase={item.heard} t={t} />
        {item.selfCorrected && <p className="cont-heard">{c.selfCorrected}</p>}
      </div>
      <span className={`cont-tag is-${kind}`}>{c[kind]}</span>
    </li>
  );
}

function ActionRow({
  action,
  label,
  icon,
  t,
}: {
  action: FollowUpAction;
  label: string;
  icon: React.ReactNode;
  t: Translations;
}) {
  const [lang] = useAppLang();
  return (
    <li className="cont-row">
      <div className="min-w-0 flex items-start gap-2">
        <span className="mt-0.5 shrink-0 text-ink-soft" aria-hidden="true">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="font-semibold text-[14px] text-ink break-words">{titleIn(lang, action.title)}</p>
          {action.due_date && (
            <p className="cont-heard">
              {t.finale.cont.due}: {formatDisplayDate(action.due_date)}
            </p>
          )}
        </div>
      </div>
      <span className="cont-tag">{label}</span>
    </li>
  );
}

export function ContinuityCard({
  continuity,
  showRecordLink = false,
}: {
  continuity: Continuity;
  showRecordLink?: boolean;
}) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const c = t.finale.cont;
  const { previous, today, next } = continuity;
  const noActions =
    !next.created.length && !next.stillOpen.length && !next.completed.length && !next.notCompleted.length;

  return (
    <section className="card p-4 sm:p-6 space-y-5 min-w-0" aria-label={c.title}>
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="section-title">{c.title}</h2>
          <p className="text-[14px] text-ink-soft">{c.subtitle}</p>
        </div>
        {showRecordLink && (
          <Link
            href={recordHref(today.recordId)}
            className="inline-flex items-center min-h-[44px] text-[14px] font-semibold text-ink underline underline-offset-4"
          >
            {c.viewRecord}
          </Link>
        )}
      </header>

      <div className="cont-grid">
        <div className="cont-col">
          <div className="cont-head">
            <h3>{c.previous}</h3>
            {previous && <span>{formatDisplayDate(previous.date)}</span>}
          </div>
          {!previous ? (
            <p className="text-[14px] text-ink-soft">{c.firstVisit}</p>
          ) : (
            <>
              <InputModeTag mode={previous.inputMode} size="sm" />
              <ul>
                {previous.values.map((v) => (
                  <li key={v.key} className="cont-row">
                    <div className="min-w-0">
                      <p className="cont-field">{t.fields[v.key]}</p>
                      <p className="cont-value">{formatValue(v.key, v.value, t)}</p>
                      <Heard phrase={v.heard} t={t} />
                    </div>
                  </li>
                ))}
              </ul>
              <p className="cont-sub">{c.openThen}</p>
              {previous.openFollowUps.length === 0 ? (
                <p className="text-[13px] text-ink-soft">{c.noOpenThen}</p>
              ) : (
                <ul className="space-y-1">
                  {previous.openFollowUps.map((f) => (
                    <li key={f.id} className="text-[14px] text-ink flex gap-2">
                      <Circle size={12} aria-hidden="true" className="mt-1 shrink-0" />
                      <span className="min-w-0 break-words">{titleIn(lang, f.title)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>

        <div className="cont-col is-today">
          <div className="cont-head">
            <h3>{c.today}</h3>
            <span>{formatDisplayDate(today.date)}</span>
          </div>
          <InputModeTag mode={today.inputMode} size="sm" />
          <ul>
            {today.changed.map((i) => (
              <ChangeRow key={i.key} item={i} kind="changed" t={t} />
            ))}
            {today.newlyRecorded.map((i) => (
              <ChangeRow key={i.key} item={i} kind="newly" t={t} />
            ))}
            {today.unchanged.map((i) => (
              <ChangeRow key={i.key} item={i} kind="unchanged" t={t} />
            ))}
            {today.gaps.map((g) => (
              <li key={g.key} className="cont-row" data-kind={g.reason}>
                <div className="min-w-0">
                  <p className="cont-field">{t.fields[g.key]}</p>
                  <p className="cont-value text-ink-soft">—</p>
                </div>
                <span className="cont-tag is-gap">
                  {g.reason === "not_recorded" ? c.notRecorded : c.missing}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="cont-col">
          <div className="cont-head">
            <h3>{c.next}</h3>
          </div>
          <div className="cont-next">
            <CalendarDays size={20} aria-hidden="true" />
            <div>
              <p className="cont-field">{c.nextPlanned}</p>
              <p className="cont-value">
                {next.nextVisit ? formatDisplayDate(next.nextVisit) : c.noNextVisit}
              </p>
            </div>
          </div>
          {noActions ? (
            <p className="text-[14px] text-ink-soft">{c.noActions}</p>
          ) : (
            <ul>
              {next.completed.map((f) => (
                <ActionRow key={f.id} action={f} label={c.completed} icon={<Check size={15} />} t={t} />
              ))}
              {next.notCompleted.map((f) => (
                <ActionRow key={f.id} action={f} label={c.notDone} icon={<X size={15} />} t={t} />
              ))}
              {next.created.map((f) => (
                <ActionRow key={f.id} action={f} label={c.created} icon={<Plus size={15} />} t={t} />
              ))}
              {next.stillOpen.map((f) => (
                <ActionRow key={f.id} action={f} label={c.stillOpen} icon={<Circle size={13} />} t={t} />
              ))}
            </ul>
          )}
        </div>
      </div>

      <p className="text-[12px] text-ink-soft">{c.factNote}</p>
    </section>
  );
}
