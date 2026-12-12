/**
 * WorklistVoice – ask the due list by voice or typing, or start someone's visit by name.
 */

"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { DueItem } from "@/lib/dueList";
import { bucketBadge, dueReason } from "@/lib/dueLabels";
import type { HouseholdProfile } from "@/lib/types";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { speak, stopSpeaking } from "@/lib/speak";
import {
  answerWorklistCommand,
  parseWorklistCommand,
  type WorklistAnswer,
} from "@/lib/worklistVoice";
import { Chip } from "@/components/ui";
import { VoiceAnswerBar } from "./VoiceAnswerBar";

export function WorklistVoice({
  items,
  households,
}: {
  items: DueItem[];
  households: HouseholdProfile[];
}) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const w = t.finale.work;
  const router = useRouter();
  const [said, setSaid] = useState("");
  const [answer, setAnswer] = useState<WorklistAnswer | null>(null);

  useEffect(() => stopSpeaking, []);

  const openVisit = (h: HouseholdProfile) =>
    router.push(`/visit?householdId=${encodeURIComponent(h.id)}`);

  function headline(a: WorklistAnswer): string {
    switch (a.kind) {
      case "list":
        return a.scope === "today"
          ? w.todayLine(a.items.length)
          : a.scope === "overdue"
          ? w.overdueLine(a.items.length)
          : w.weekLine(a.items.length);
      case "start":
        return w.starting(a.household.name);
      case "choose":
        return w.whichOne;
      case "not_found":
        return w.notFound(a.name);
      case "unknown":
        return w.notUnderstood;
    }
  }

  function handle(text: string, source: "voice" | "typed") {
    const next = answerWorklistCommand(parseWorklistCommand(text), items, households);
    setSaid(text);
    setAnswer(next);
    // Spoken questions get a spoken reply; typed ones stay silent.
    if (source === "voice" && next.kind !== "start") {
      const names = next.kind === "list" ? next.items.slice(0, 8).map((i) => i.household_name) : [];
      speak([headline(next), ...names].join(" "), lang);
    }
    if (next.kind === "start") openVisit(next.household);
  }

  return (
    <section className="card p-4 space-y-3 min-w-0 no-print" aria-label={w.title}>
      <div>
        <h2 className="font-bold text-[16px] text-ink">{w.title}</h2>
        <p className="text-[13px] text-ink-soft">{w.hint}</p>
      </div>
      <VoiceAnswerBar
        lang={lang}
        placeholder={w.placeholder}
        inputLabel={w.title}
        onInteract={stopSpeaking}
        onAnswer={handle}
      />
      {answer && (
        <div className="space-y-2.5" aria-live="polite">
          <p className="text-[13px] text-ink-soft break-words">
            {w.heardLabel}: &ldquo;{said}&rdquo;
          </p>
          <p className="text-[15px] font-bold text-ink">{headline(answer)}</p>
          {answer.kind === "list" && answer.items.length > 0 && (
            <ul className="divide-y divide-line">
              {answer.items.map((i) => (
                <li key={i.key} className="py-2 flex flex-wrap justify-between gap-x-3 gap-y-0.5 text-[14px]">
                  <span className="font-semibold text-ink">
                    {i.household_name}
                    {i.village ? ` (${i.village})` : ""}
                  </span>
                  <span className="text-ink-soft">
                    {dueReason(i, t)} · {bucketBadge(i.bucket, t).label}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {answer.kind === "choose" && (
            <div className="flex flex-wrap gap-2">
              {answer.households.map((h) => (
                <Chip key={h.id} onClick={() => openVisit(h)}>
                  {h.village ? `${h.name} (${h.village})` : h.name}
                </Chip>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
