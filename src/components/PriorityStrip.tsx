/** PriorityStrip – "Go here first": households past a referral limit, and what is still open. */

"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, FileText, Mic } from "lucide-react";
import { levelLabel, reasonText, safetyCopy } from "@/lib/clinical/copy";
import { priorityItems, type DueItem } from "@/lib/dueList";
import { formatDisplayDate } from "@/lib/dates";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { householdHref } from "@/lib/routes";

export function PriorityStrip({ items, showEmpty = false }: { items: DueItem[]; showEmpty?: boolean }) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const c = safetyCopy(lang);
  const first = priorityItems(items);
  if (first.length === 0) {
    return showEmpty ? <p className="no-print card p-6 text-center text-[15px] text-ink-soft">{c.noneFirst}</p> : null;
  }
  return (
    <section className="no-print space-y-3 min-w-0" aria-label={c.first}>
      <h2 className="flex items-center gap-2 font-bold text-[17px] text-ink">
        <AlertTriangle size={18} className="text-[var(--red-dk)]" aria-hidden="true" />
        {c.first} · {first.length}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {first.map((it) => (
          <div key={it.household_id} className="safety-alert space-y-2.5 min-w-0" data-level={it.priority!.level}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <Link href={householdHref(it.household_id)} className="font-bold text-[17px] text-ink hover:underline break-words min-w-0">
                {it.household_name}
              </Link>
              <span className={`badge ${it.priority!.level === "refer_now" ? "badge-red" : "badge-amber"}`}>{levelLabel(it.priority!.level, lang)}</span>
            </div>
            <p className="text-[15px] font-semibold text-ink break-words">{it.priority!.hits.map((h) => reasonText(h, lang)).join(", ")}</p>
            <p className="text-[13px] text-ink-soft">
              {formatDisplayDate(it.priority!.date)}
              {it.village ? ` · ${it.village}` : ""} · {it.priority!.referred ? c.notSeen : c.notReferred}
              {it.is_demo && <span className="badge badge-grey text-[10px] ml-2">{t.dashboard.demoBadge}</span>}
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href={`/visit?householdId=${encodeURIComponent(it.household_id)}`} className="btn-accent gap-1.5 !min-h-[48px]" style={{ textDecoration: "none" }}>
                <Mic size={16} aria-hidden="true" />
                {t.ops.due.startVisitBtn}
              </Link>
              {it.priority!.referred && (
                <Link href="/referrals" className="btn-secondary gap-1.5 !min-h-[48px]" style={{ textDecoration: "none" }}>
                  <FileText size={16} aria-hidden="true" />
                  Referral
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
