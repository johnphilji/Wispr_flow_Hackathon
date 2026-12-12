/**
 * ConfirmScreen – Step 3 grouped review & confirmation screen, localized.
 */

"use client";

import React, { useState, useEffect } from "react";
import type { CorrectionEntry, FieldKey, Status, VisitDraft, VisitRecord } from "@/lib/types";
import { applyCorrectionUtterance, type QuickReplyChip } from "@/lib/dialogue";
import { formatDisplayDate } from "@/lib/dates";
import { useGuideActions } from "@/lib/guide/bus";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { speak, stopSpeaking } from "@/lib/speak";
import {
  BottomSheet,
  Button,
  Card,
  Chip,
  Icon,
  StatusPill,
} from "./ui";
import { FieldEditor } from "./FieldEditors";
import { InputModeTag } from "./InputModeTag";
import { VisitComparisonCard } from "./VisitComparisonCard";
import { VoiceAnswerBar } from "./VoiceAnswerBar";

interface ConfirmScreenProps {
  draft: VisitDraft;
  previousVisit?: VisitRecord | null;
  onUpdateDraft: (updated: VisitDraft) => void;
  /** Resolves true once the visit is on the device. */
  onConfirmSave: (finalDraft: VisitDraft) => Promise<boolean>;
  onBackToChat: () => void;
}

export function ConfirmScreen({
  draft,
  previousVisit = null,
  onUpdateDraft,
  onConfirmSave,
  onBackToChat,
}: ConfirmScreenProps) {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const [editingField, setEditingField] = useState<FieldKey | null>(null);
  const [highlightedKeys, setHighlightedKeys] = useState<FieldKey[]>([]);
  const [correctionFeedback, setCorrectionFeedback] = useState<{
    text: string;
    chips?: QuickReplyChip[];
  } | null>(null);
  const [hasSynthesisVoice, setHasSynthesisVoice] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const checkVoices = () => {
        try {
          setHasSynthesisVoice(window.speechSynthesis.getVoices().length > 0);
        } catch {
          setHasSynthesisVoice(false);
        }
      };
      checkVoices();
      window.speechSynthesis.onvoiceschanged = checkVoices;
    }
    return () => {
      stopSpeaking();
    };
  }, []);

  function flashHighlight(keys: FieldKey[]) {
    setHighlightedKeys(keys);
    setTimeout(() => setHighlightedKeys([]), 2200);
  }

  function formatRowValue(
    key: FieldKey,
    val: string | number | boolean | undefined
  ): string {
    if (val === undefined || val === null || val === "") return "—";
    if (key === "iron_given" && typeof val === "boolean") {
      return val ? t.values.yes : t.values.no;
    }
    if (key === "weight_kg") return `${val} kg`;
    if (key === "hemoglobin") {
      return val === "not_recorded" ? t.values.notChecked : `${val} g/dL`;
    }
    if ((key === "visit_date" || key === "next_visit") && typeof val === "string") {
      return formatDisplayDate(val);
    }
    return String(val);
  }

  function handleSaveFieldEdit(
    key: FieldKey,
    newValue: string | number | boolean | undefined,
    newStatus: Status,
    note?: string
  ) {
    const prevVal = draft.values[key];
    const entry: CorrectionEntry = {
      field: key,
      previous_value: prevVal,
      new_value: newValue,
      source: "manual",
      timestamp: new Date().toISOString(),
    };
    const nextDraft: VisitDraft = {
      ...draft,
      values: { ...draft.values },
      meta: { ...draft.meta },
      correction_history: [...(draft.correction_history ?? []), entry],
    };
    if (newValue === undefined) delete nextDraft.values[key];
    else (nextDraft.values as Record<string, unknown>)[key] = newValue;

    nextDraft.meta[key] = { ...nextDraft.meta[key], status: newStatus, note };
    onUpdateDraft(nextDraft);
    setEditingField(null);
    flashHighlight([key]);
  }

  function handleConfirmAssumed(key: FieldKey) {
    const nextDraft: VisitDraft = {
      ...draft,
      values: { ...draft.values },
      meta: { ...draft.meta },
    };
    nextDraft.meta[key] = {
      ...nextDraft.meta[key],
      status: "confirmed",
      note: undefined,
    };
    onUpdateDraft(nextDraft);
    flashHighlight([key]);
  }

  function handleCorrectionSubmit(text: string, source: "voice" | "typed") {
    const res = applyCorrectionUtterance(draft, text);
    const timestamp = new Date().toISOString();
    const entries: CorrectionEntry[] = res.updatedFields.map((field) => ({
      field,
      previous_value: draft.values[field],
      new_value: res.draft.values[field],
      source: source === "voice" ? "voice" : "manual",
      source_phrase: text,
      timestamp,
    }));
    onUpdateDraft({
      ...res.draft,
      correction_history: [...(draft.correction_history ?? []), ...entries],
    });
    setCorrectionFeedback({ text: res.reply, chips: res.chips });
    if (res.updatedFields.length > 0) {
      flashHighlight(res.updatedFields);
    }
    return res.reply;
  }

  function handleReadBack() {
    const lines = groups
      .flatMap((g) => g.keys)
      .filter((k) => draft.meta[k].status !== "missing")
      .map((k) =>
        draft.meta[k].status === "not_recorded"
          ? `${t.fields[k]}: ${t.statuses.not_recorded}.`
          : `${t.fields[k]}: ${formatRowValue(k, draft.values[k])}.`
      );
    setIsSpeaking(true);
    speak(lines.join(" "), lang, () => setIsSpeaking(false));
  }

  const groups: Array<{
    title: string;
    subtitle: string;
    keys: FieldKey[];
  }> = [
    {
      title: t.confirm.groups.pehchaan.title,
      subtitle: t.confirm.groups.pehchaan.subtitle,
      keys: ["woman_name", "visit_date"],
    },
    {
      title: t.confirm.groups.garbhavastha.title,
      subtitle: t.confirm.groups.garbhavastha.subtitle,
      keys: [
        "pregnancy_month",
        "weight_kg",
        "iron_given",
        "hemoglobin",
        "blood_pressure",
      ],
    },
    {
      title: t.confirm.groups.agliVisit.title,
      subtitle: t.confirm.groups.agliVisit.subtitle,
      keys: ["next_visit"],
    },
  ];

  const hasWomanName =
    Boolean(draft.values.woman_name?.trim()) &&
    draft.meta.woman_name.status !== "missing";
  const hasVisitDate = Boolean(draft.values.visit_date);
  const visitAssumed = draft.meta.visit_date.status === "assumed";
  const nextAssumed = draft.meta.next_visit.status === "assumed";
  const canSave = hasWomanName && hasVisitDate && !visitAssumed && !nextAssumed;

  let blockingMessage = "";
  if (!hasWomanName) {
    blockingMessage = t.confirm.blockingName;
  } else if (nextAssumed) {
    blockingMessage = t.confirm.blockingNextVisit;
  } else if (visitAssumed) {
    blockingMessage = t.confirm.blockingVisitDate;
  }

  const assumedKey = nextAssumed ? "next_visit" : visitAssumed ? "visit_date" : null;
  useGuideActions({
    save: canSave ? () => onConfirmSave(draft) : undefined,
    saveBlocked: canSave
      ? undefined
      : hasWomanName && assumedKey
      ? {
          text: `${t.fields[assumedKey]}: ${formatRowValue(assumedKey, draft.values[assumedKey])}. ${t.guide.yesNoAgain}`,
          confirm: () => handleConfirmAssumed(assumedKey),
        }
      : { text: blockingMessage },
    correct: (text) => handleCorrectionSubmit(text, "voice"),
    repeat: handleReadBack,
  });

  return (
    <section aria-label="Review and confirm visit record" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-h1 text-ink">{t.confirm.title}</h2>
          <p className="text-secondary text-ink-soft">{t.confirm.subtitle}</p>
        </div>
        <InputModeTag mode={draft.input_mode} size="sm" />
      </div>

      {draft.input_mode === "simulated" && (
        <div className="rounded-input bg-[var(--amber-soft)] px-3.5 py-2 text-caption font-semibold text-[var(--amber-dk)]">
          {t.visit.simulatedBanner}
        </div>
      )}

      {/* Factual comparison with previous confirmed visit */}
      {previousVisit && (
        <VisitComparisonCard previousVisit={previousVisit} current={draft} />
      )}

      {/* Voice/text correction bar */}
      <Card className="space-y-2.5">
        <p className="text-secondary font-bold text-ink">
          {t.confirm.correctionPrompt}
        </p>
        <VoiceAnswerBar
          lang={lang}
          placeholder={t.confirm.correctionPlaceholder}
          inputLabel={t.confirm.correctionPrompt}
          onInteract={stopSpeaking}
          onAnswer={handleCorrectionSubmit}
        />

        {correctionFeedback && (
          <div className="space-y-2" aria-live="polite">
            <p className="text-secondary font-semibold text-primary-ink bg-primary-tint rounded-input px-3 py-2">
              {correctionFeedback.text}
            </p>
            {correctionFeedback.chips && (
              <div className="flex flex-wrap gap-2">
                {correctionFeedback.chips.map((c) => (
                  <Chip
                    key={c.value}
                    onClick={() => {
                      const mapField: Record<string, FieldKey> = {
                        naam: "woman_name",
                        mahina: "pregnancy_month",
                        weight: "weight_kg",
                        iron: "iron_given",
                        hemoglobin: "hemoglobin",
                        "next visit": "next_visit",
                      };
                      const target = mapField[c.value];
                      if (target) setEditingField(target);
                    }}
                  >
                    {c.label}
                  </Chip>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Grouped Cards */}
      {groups.map((group) => (
        <div key={group.title} className="space-y-2">
          <div>
            <h3 className="text-h2 font-bold text-ink">{group.title}</h3>
            <p className="text-caption text-ink-soft">{group.subtitle}</p>
          </div>

          <Card className="p-0 overflow-hidden divide-y divide-line">
            {group.keys.map((key) => {
              const meta = draft.meta[key];
              const isAssumed = meta.status === "assumed";
              const isHighlighted = highlightedKeys.includes(key);

              return (
                <div
                  key={key}
                  className={[
                    "p-4 space-y-2 transition-colors",
                    isHighlighted
                      ? "bg-primary-tint/35"
                      : isAssumed
                      ? "bg-[var(--amber-soft)]/50"
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-body font-bold text-ink leading-tight">
                      {t.fields[key]}
                    </p>
                    <StatusPill status={meta.status} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-h2 font-semibold text-ink">
                      {formatRowValue(key, draft.values[key])}
                    </p>

                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                      {isAssumed && (
                        <Button
                          size="md"
                          onClick={() => handleConfirmAssumed(key)}
                        >
                          {t.confirm.theekHai}
                        </Button>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditingField(key)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-bg-deep border border-line px-3.5 py-2 min-h-[48px] text-caption font-semibold text-primary-ink hover:border-primary press-feedback"
                      >
                        <Icon name="edit" size={15} />
                        <span>{t.confirm.editBtn}</span>
                      </button>
                    </div>
                  </div>

                  {meta.source_phrase && (
                    <p className="text-caption text-ink-soft bg-bg rounded-input px-3 py-1.5 border border-line">
                      <span className="font-semibold">
                        {t.registers.heardLabel}
                      </span>{" "}
                      &ldquo;{meta.source_phrase}&rdquo;
                    </p>
                  )}
                </div>
              );
            })}
          </Card>
        </div>
      ))}

      {/* ActionBar */}
      <div className="space-y-3 pt-2">
        {!canSave && blockingMessage && (
          <p className="text-secondary font-semibold text-[var(--amber-dk)] text-center">
            {blockingMessage}
          </p>
        )}

        {hasSynthesisVoice && (
          <Button
            variant="secondary"
            size="md"
            fullWidth
            onClick={handleReadBack}
          >
            <Icon name="speaker" size={20} />
            <span>
              {isSpeaking ? t.confirm.readingBack : t.confirm.readBackBtn}
            </span>
          </Button>
        )}

        <Button
          size="lg"
          fullWidth
          disabled={!canSave}
          onClick={() => void onConfirmSave(draft)}
        >
          {t.confirm.saveBtn}
        </Button>

        <Button
          variant="ghost"
          size="md"
          fullWidth
          onClick={onBackToChat}
        >
          {t.confirm.backToChat}
        </Button>
      </div>

      {/* BottomSheet field editor */}
      <BottomSheet
        open={editingField !== null}
        onClose={() => setEditingField(null)}
        title={editingField ? t.fields[editingField] : t.confirm.editBtn}
      >
        {editingField && (
          <FieldEditor
            fieldKey={editingField}
            currentValue={draft.values[editingField]}
            onSave={(val, status, note) =>
              handleSaveFieldEdit(editingField, val, status, note)
            }
            onCancel={() => setEditingField(null)}
          />
        )}
      </BottomSheet>
    </section>
  );
}
