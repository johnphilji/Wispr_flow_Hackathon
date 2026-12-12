/** PregnancyFacts – weeks, age and expected delivery date heard in the visit, one line. */

"use client";

import React from "react";
import { formatDisplayDate } from "@/lib/dates";
import { readingLabel, safetyCopy } from "@/lib/clinical/copy";
import type { PregnancyDetails } from "@/lib/clinical/pregnancy";
import { useAppLang } from "@/lib/i18n";

export function PregnancyFacts({ details: d }: { details: PregnancyDetails }) {
  const [lang] = useAppLang();
  const facts: Array<[string, string]> = [];
  if (d.age !== undefined) facts.push([readingLabel("age", lang), String(d.age)]);
  if (d.weeks !== undefined) facts.push([readingLabel("weeks", lang), `${d.weeks}${d.lmp ? ` (${safetyCopy(lang).approx})` : ""}`]);
  if (d.edd) facts.push([readingLabel("edd", lang), formatDisplayDate(d.edd)]);
  if (facts.length === 0) return null;
  return (
    <dl className="flex flex-wrap gap-2 m-0">
      {facts.map(([k, v]) => (
        <div key={k} className="rounded-full bg-bg-deep px-3 py-1.5 text-[13.5px] text-ink flex gap-1.5">
          <dt className="text-ink-soft">{k}</dt>
          <dd className="font-bold m-0">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
