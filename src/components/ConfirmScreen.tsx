/**
 * ConfirmScreen – Step 3 grouped review & confirmation screen, localized.
 */

"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import type { CorrectionEntry, FieldKey, Status, VisitDraft, VisitRecord } from "@/lib/types";
import { applyCorrectionUtterance, type QuickReplyChip } from "@/lib/dialogue";
import { formatDisplayDate } from "@/lib/dates";
import { useGuideActions } from "@/lib/guide/bus";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { canSpeak, speak, stopSpeaking } from "@/lib/speak";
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
  const [saving, setSaving] = useState(false);
  /** Save was tapped and something is still open: ask for it here, then save. */
  const [askKey, setAskKey] = useState<"next_visit" | "visit_date" | null>(null);
  const saveAfterEdit = useRef(false);

  useEffect(() => {
    setHasSynthesisVoice(canSpeak());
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
    if (saveAfterEdit.current) void trySave(nextDraft);
  }

  /** Never a dead button: saves, or asks for the one thing that is missing. */
  async function trySave(d: VisitDraft) {
    if (saving) return;
    stopSpeaking();
    const named = Boolean(d.values.woman_name?.trim()) && d.meta.woman_name.status !== "missing";
    const toAsk = (["visit_date", "next_visit"] as const).find((k) => d.meta[k].status === "assumed");
    if (!named || !d.values.visit_date) {
      saveAfterEdit.current = true;
      setEditingField(named ? "visit_date" : "woman_name");
      return;
    }
    saveAfterEdit.current = false;
    if (toAsk) {
      setAskKey(toAsk);
      return;
    }
    setSaving(true);
    try {
      await onConfirmSave(d);
    } finally {
      setSaving(false);
    }
  }

  function closeEditor() {
    saveAfterEdit.current = false;
    setEditingField(null);
  }

  function handleConfirmAssumed(key: FieldKey): VisitDraft {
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
    return nextDraft;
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
          confirm: () => void handleConfirmAssumed(assumedKey),
        }
      : { text: blockingMessage },
    correct: (text) => handleCorrectionSubmit(text, "voice"),
    repeat: handleReadBack,
  });

  return (
    <section aria-label="Review and confirm visit record" className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-h1 text-ink">{t.confirm.subtitle}</h2>
          <div className="mt-2">
            <InputModeTag mode={draft.input_mode} size="sm" />
          </div>
        </div>
        {hasSynthesisVoice && (
          <button
            type="button"
            onClick={handleReadBack}
            aria-label={isSpeaking ? t.confirm.readingBack : t.confirm.readBackBtn}
            className="btn-secondary shrink-0 !p-0 !w-12 !min-h-[48px] justify-center"
          >
            <Icon name="speaker" size={20} />
          </button>
        )}
      </div>

      {draft.input_mode === "simulated" && (
        <div className="rounded-input bg-[var(--amber-soft)] px-3.5 py-2 text-caption font-semibold text-[var(--amber-dk)]">
          {t.visit.simulatedBanner}
        </div>
      )}

      {groups.map((group) => (
        <div key={group.title} className="space-y-2">
          <h3 className="text-[14px] font-semibold text-ink-soft">{group.title}</h3>
          <Card className="p-0 overflow-hidden divide-y divide-line">
            {group.keys.map((key) => {
              const meta = draft.meta[key];
              const isAssumed = meta.status === "assumed";
              // A plain heard value needs no label; only what is open or unusual is marked.
              const plain = meta.status === "extracted" || meta.status === "confirmed";
              return (
                <div
                  key={key}
                  className={`px-4 py-3 transition-colors ${
                    highlightedKeys.includes(key) ? "bg-primary-tint/35" : isAssumed ? "bg-[var(--amber-soft)]" : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-[13.5px] text-ink-soft">{t.fields[key]}</p>
                      <p className={`text-[19px] leading-snug font-semibold break-words ${draft.values[key] === undefined ? "text-ink-faint" : "text-ink"}`}>
                        {formatRowValue(key, draft.values[key])}
                      </p>
                      {plain && meta.source_phrase && (
                        <p className="text-[13px] text-ink-soft break-words">
                          {t.registers.heardLabel} &ldquo;{meta.source_phrase}&rdquo;
                        </p>
                      )}
                    </div>
                    {!plain && <StatusPill status={meta.status} />}
                    <button
                      type="button"
                      onClick={() => setEditingField(key)}
                      aria-label={`${t.confirm.editBtn}: ${t.fields[key]}`}
                      className="shrink-0 inline-flex items-center justify-center w-12 h-12 -mr-2 rounded-full text-ink-soft hover:text-ink hover:bg-bg-deep press-feedback"
                    >
                      <Icon name="edit" size={18} />
                    </button>
                  </div>
                  {isAssumed && (
                    <Button size="md" fullWidth className="mt-2 !min-h-[48px]" onClick={() => handleConfirmAssumed(key)}>
                      {t.confirm.theekHai}
                    </Button>
                  )}
                </div>
              );
            })}
          </Card>
        </div>
      ))}

      {/* Voice/text correction bar */}
      <Card className="space-y-2.5">
        <p className="text-[15px] font-semibold text-ink">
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

      {previousVisit && <VisitComparisonCard previousVisit={previousVisit} current={draft} />}

      <button type="button" onClick={onBackToChat} className="btn-ghost w-full min-h-[48px] justify-center">
        {t.confirm.backToChat}
      </button>

      <div className="save-dock space-y-2">
        {!canSave && blockingMessage && (
          <p role="status" className="text-[14px] font-semibold text-[var(--amber-dk)] text-center">{blockingMessage}</p>
        )}
        <button
          type="button"
          aria-busy={saving}
          onClick={() => void trySave(draft)}
          className="btn-accent w-full !min-h-[60px] !text-[18px]"
        >
          {saving && <Loader2 size={20} className="animate-spin" aria-hidden="true" />}
          {t.confirm.saveBtn}
        </button>
      </div>

      <BottomSheet open={askKey !== null} onClose={() => setAskKey(null)} title={askKey ? t.fields[askKey] : ""}>
        {askKey && (
          <div className="space-y-4">
            <p className="font-display text-[30px] font-bold text-ink">{formatRowValue(askKey, draft.values[askKey])}</p>
            <button
              type="button"
              className="btn-accent w-full !min-h-[60px] !text-[18px]"
              onClick={() => {
                const next = handleConfirmAssumed(askKey);
                setAskKey(null);
                void trySave(next);
              }}
            >
              {t.confirm.theekHai}
            </button>
            <button
              type="button"
              className="btn-secondary w-full min-h-[52px]"
              onClick={() => {
                saveAfterEdit.current = true;
                setEditingField(askKey);
                setAskKey(null);
              }}
            >
              {t.confirm.editBtn}
            </button>
          </div>
        )}
      </BottomSheet>

      {/* BottomSheet field editor */}
      <BottomSheet
        open={editingField !== null}
        onClose={closeEditor}
        title={editingField ? t.fields[editingField] : t.confirm.editBtn}
      >
        {editingField && (
          <FieldEditor
            fieldKey={editingField}
            currentValue={draft.values[editingField]}
            onSave={(val, status, note) =>
              handleSaveFieldEdit(editingField, val, status, note)
            }
            onCancel={closeEditor}
          />
        )}
      </BottomSheet>
    </section>
  );
}
