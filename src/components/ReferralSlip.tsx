/** ReferralSlip – the slip itself, on screen and on paper, plus print and share buttons. */

"use client";

import React, { useState } from "react";
import { MessageCircle, Printer } from "lucide-react";
import { levelLabel, readingLabel, reasonText, safetyCopy, sourceLine } from "@/lib/clinical/copy";
import { topLevel } from "@/lib/clinical/referralRules";
import { slipText, slipTime } from "@/lib/clinical/slip";
import { useAppLang } from "@/lib/i18n";
import { titleIn } from "@/lib/uiWords";
import type { HouseholdProfile, ReferralRecord } from "@/lib/types";

export function ReferralSlip({ referral: r, household: h }: { referral: ReferralRecord; household: HouseholdProfile | null }) {
  const [lang] = useAppLang();
  const c = safetyCopy(lang);
  const level = topLevel(r.flags ?? []);
  const rows: Array<[string, string | undefined]> = [
    [c.person, r.person_name],
    [c.household, h?.household_code],
    [c.village, h?.village],
    [c.date, slipTime(r)],
    [c.facility, r.facility],
    ["ASHA", r.referring_worker === "ASHA Worker" ? "____________" : r.referring_worker],
  ];
  return (
    <article className="referral-slip space-y-4 min-w-0" aria-label={c.slipTitle}>
      <header className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-[20px] text-ink">{c.slipTitle}</h2>
          {level && <span className={`badge ${level === "refer_now" ? "badge-red" : "badge-amber"}`}>{levelLabel(level, lang)}</span>}
        </div>
        {r.is_demo && <p className="text-[13px] font-bold text-[var(--amber-dk)]">{c.demo}</p>}
        <p className="text-[12.5px] text-ink-soft">{c.slipNote}</p>
      </header>

      <dl>
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <React.Fragment key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </React.Fragment>
        ))}
      </dl>

      <section className="space-y-1.5">
        <h3 className="font-bold text-[15px] text-ink">{c.reasons}</h3>
        {r.flags?.length ? (
          <ul className="list-disc pl-5 space-y-1 text-[15px] text-ink">
            {r.flags.map((f) => (
              <li key={f.id}>
                <span className="font-semibold">{reasonText(f, lang)}</span>
                <span className="block text-[12px] text-ink-soft">{sourceLine(f.id, lang)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[15px] text-ink">{titleIn(lang, r.reason)}</p>
        )}
      </section>

      {!!r.readings?.length && (
        <section className="space-y-1.5">
          <h3 className="font-bold text-[15px] text-ink">{c.readings}</h3>
          <dl>
            {r.readings.map((x) => (
              <React.Fragment key={x.key}>
                <dt>{readingLabel(x.key, lang)}</dt>
                <dd>{x.value}</dd>
              </React.Fragment>
            ))}
          </dl>
        </section>
      )}

      <p className="text-[13px] font-semibold text-ink">{c.decides}</p>
      {level === "refer_now" && <p className="text-[13px] text-ink">{c.ambulance}</p>}
      <div className="grid grid-cols-2 gap-4 pt-5 text-[12.5px] text-ink-soft">
        <p className="border-t border-line pt-1">{c.sign} (ASHA)</p>
        <p className="border-t border-line pt-1">{c.receivedBy}</p>
      </div>
    </article>
  );
}

export function SlipActions({ referral, household, onPrint }: { referral: ReferralRecord; household: HouseholdProfile | null; onPrint: () => void }) {
  const [lang] = useAppLang();
  const c = safetyCopy(lang);
  const [copied, setCopied] = useState(false);

  async function share() {
    const text = slipText(referral, household, lang);
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
      }
    } catch {
      // Closed without sending
    }
  }
  return (
    <div className="no-print space-y-2">
      <div className="flex flex-wrap gap-2.5">
        <button type="button" onClick={() => void share()} className="btn-accent gap-2 !min-h-[52px]">
          <MessageCircle size={18} aria-hidden="true" />
          {copied ? c.copied : c.share}
        </button>
        <button type="button" onClick={onPrint} className="btn-secondary gap-2 !min-h-[52px]">
          <Printer size={18} aria-hidden="true" />
          {c.print}
        </button>
      </div>
      <p className="text-[12.5px] text-ink-soft">{c.shareNote}</p>
    </div>
  );
}
