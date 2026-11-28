/**
 * ConfirmScreen – Step 3 review & explicit confirmation screen.
 *
 * - Renders all fields as cards with value, status chip, source phrase, and a "Change" button
 *   that opens FieldEditor inline.
 * - Supports spoken or typed single-field corrections via applyCorrectionUtterance().
 * - Highlights assumed values (visit_date and proposed next_visit) and requires individual
 *   confirmation before enabling "Sahi hai, save karein".
 * - Shows visible list of missing and assumed fields.
 * - Optional read-back using speechSynthesis (hidden if no voice is available; text always shown).
 */

"use client";

import React, { useState, useEffect, useRef } from "react";
import type { FieldKey, Status, VisitDraft } from "@/lib/types";
import { FIELD_ORDER } from "@/lib/extract";
import { applyCorrectionUtterance, type QuickReplyChip } from "@/lib/dialogue";
import { formatDisplayDate } from "@/lib/dates";
import { createRecognizer, isSpeechSupported, type RecognizerController } from "@/lib/speech";
import { FieldCard } from "./FieldCard";
import { FieldEditor } from "./FieldEditors";
import { InputModeTag } from "./InputModeTag";

interface ConfirmScreenProps {
  draft: VisitDraft;
  onUpdateDraft: (updated: VisitDraft) => void;
  onConfirmSave: (finalDraft: VisitDraft) => void;
  onBackToChat: () => void;
}

const ASSUMED_KEYS: FieldKey[] = ["visit_date", "next_visit"];

const FIELD_DISPLAY_NAMES: Record<FieldKey, string> = {
  woman_name: "Mahila ka Naam",
  pregnancy_month: "Garbh ka Mahina",
  weight_kg: "Wajan (kg)",
  iron_given: "Iron ki Goli",
  hemoglobin: "Hemoglobin (Hb)",
  next_visit: "Agali Mulaakat",
  blood_pressure: "Blood Pressure",
  visit_date: "Mulaakat ki Taareekh",
};

function buildReadBackText(draft: VisitDraft): string {
  const v = draft.values;
  const parts: string[] = [];
  if (v.woman_name) parts.push(`Naam ${v.woman_name}.`);
  if (v.pregnancy_month !== undefined) parts.push(`Mahina ${v.pregnancy_month}.`);
  if (v.weight_kg !== undefined) parts.push(`Wajan ${v.weight_kg} kilo.`);
  if (v.iron_given !== undefined) {
    parts.push(`Iron ki goli ${v.iron_given ? "di hai" : "nahi di"}.`);
  }
  if (v.hemoglobin === "not_recorded") {
    parts.push("Hemoglobin check nahi hua.");
  } else if (v.hemoglobin !== undefined) {
    parts.push(`Hemoglobin ${v.hemoglobin}.`);
  }
  if (v.next_visit) {
    parts.push(`Agli visit ${formatDisplayDate(v.next_visit)}.`);
  }
  if (v.visit_date) {
    parts.push(`Visit date ${formatDisplayDate(v.visit_date)}.`);
  }
  return parts.join(" ");
}

export function ConfirmScreen({
  draft,
  onUpdateDraft,
  onConfirmSave,
  onBackToChat,
}: ConfirmScreenProps) {
  const [editingField, setEditingField] = useState<FieldKey | null>(null);
  const [correctionInput, setCorrectionInput] = useState("");
  const [correctionFeedback, setCorrectionFeedback] = useState<{
    text: string;
    chips?: QuickReplyChip[];
  } | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [speechAvailable, setSpeechAvailable] = useState(false);

  const [hasSynthesisVoice, setHasSynthesisVoice] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const recognizerRef = useRef<RecognizerController | null>(null);

  useEffect(() => {
    setSpeechAvailable(isSpeechSupported());

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const checkVoices = () => {
        try {
          const voices = window.speechSynthesis.getVoices();
          setHasSynthesisVoice(voices.length > 0);
        } catch {
          setHasSynthesisVoice(false);
        }
      };
      checkVoices();
      window.speechSynthesis.onvoiceschanged = checkVoices;
    }

    return () => {
      recognizerRef.current?.abort();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  function handleSaveFieldEdit(
    key: FieldKey,
    newValue: string | number | boolean | undefined,
    newStatus: Status,
    note?: string
  ) {
    const nextDraft: VisitDraft = {
      ...draft,
      values: { ...draft.values },
      meta: { ...draft.meta },
    };

    if (newValue === undefined) {
      delete nextDraft.values[key];
    } else {
      (nextDraft.values as Record<string, unknown>)[key] = newValue;
    }

    nextDraft.meta[key] = {
      ...nextDraft.meta[key],
      status: newStatus,
      note,
    };

    onUpdateDraft(nextDraft);
    setEditingField(null);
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
  }

  function handleCorrectionSubmit(utteranceText?: string) {
    const text = (utteranceText ?? correctionInput).trim();
    if (!text) return;
    const res = applyCorrectionUtterance(draft, text);
    onUpdateDraft(res.draft);
    setCorrectionFeedback({ text: res.reply, chips: res.chips });
    setCorrectionInput("");
  }

  function handleToggleMic() {
    if (isListening) {
      recognizerRef.current?.stop();
      setIsListening(false);
      return;
    }

    recognizerRef.current?.abort();
    const controller = createRecognizer({
      lang: draft.lang,
      onInterim: (t) => {
        if (t) setCorrectionInput(t);
      },
      onFinal: (finalChunk) => {
        if (finalChunk) {
          recognizerRef.current?.stop();
          setIsListening(false);
          handleCorrectionSubmit(finalChunk);
        }
      },
      onError: () => {
        setIsListening(false);
      },
      onEnd: () => {
        setIsListening(false);
      },
    });
    recognizerRef.current = controller;
    setIsListening(true);
    controller.start();
  }

  const readBackText = buildReadBackText(draft);

  function handleReadBack() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(readBackText);
      const voices = window.speechSynthesis.getVoices();
      const hiVoice = voices.find((v) => v.lang.startsWith("hi") || v.lang.startsWith("en-IN"));
      if (hiVoice) utter.voice = hiVoice;
      utter.lang = draft.lang === "mr" ? "mr-IN" : draft.lang === "en" ? "en-IN" : "hi-IN";
      utter.onstart = () => setIsSpeaking(true);
      utter.onend = () => setIsSpeaking(false);
      utter.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utter);
    } catch {
      setIsSpeaking(false);
    }
  }

  const missingFields = FIELD_ORDER.filter(
    (k) => draft.meta[k].status === "missing"
  );
  const assumedFields = FIELD_ORDER.filter(
    (k) => draft.meta[k].status === "assumed"
  );
  const hasWomanName =
    Boolean(draft.values.woman_name?.trim()) &&
    draft.meta.woman_name.status !== "missing";
  const hasVisitDate = Boolean(draft.values.visit_date);
  const allAssumedConfirmed = ASSUMED_KEYS.every(
    (k) => draft.meta[k].status !== "assumed"
  );
  const canSave = hasWomanName && hasVisitDate && allAssumedConfirmed;

  return (
    <section aria-label="Review and confirm visit record" className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[22px] font-bold text-brand-text">
            Jaanch aur Confirm karein
          </h2>
          <p className="text-[15px] text-gray-500">
            Review every field and confirm assumed dates before saving
          </p>
        </div>
        <InputModeTag mode={draft.input_mode} />
      </div>

      {draft.input_mode === "simulated" && (
        <div className="rounded-lg bg-amber-100 border border-amber-400 px-3 py-2 text-[14px] font-semibold text-amber-900">
          ⚠️ Simulated demo narration – not live voice
        </div>
      )}

      {/* Read-back text (always shown) + optional audio button */}
      <div className="rounded-2xl bg-teal-50 border border-teal-200 px-4 py-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="font-bold text-[16px] text-teal-900">
            Saaransh / Summary
          </p>
          {hasSynthesisVoice && (
            <button
              type="button"
              onClick={handleReadBack}
              className="rounded-xl bg-white border border-teal-300 px-4 py-2 min-h-[56px] text-[16px] font-semibold text-teal-900 hover:bg-teal-100 transition-colors"
            >
              {isSpeaking ? "🔊 Sunaa raha hoon…" : "🔊 Suniye / Read back"}
            </button>
          )}
        </div>
        <p className="text-[18px] text-brand-text leading-relaxed">
          {readBackText}
        </p>
      </div>

      {/* Missing & Assumed summary */}
      {(missingFields.length > 0 || assumedFields.length > 0) && (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 px-4 py-4 space-y-3">
          {assumedFields.length > 0 && (
            <div className="space-y-2">
              <p className="font-bold text-[16px] text-amber-900">
                ⚠️ Assumed values — save karne se pehle confirm karein:
              </p>
              <div className="space-y-2">
                {assumedFields.map((k) => (
                  <div
                    key={k}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white border border-amber-300 px-3 py-2.5"
                  >
                    <div>
                      <p className="font-bold text-[16px] text-brand-text">
                        {FIELD_DISPLAY_NAMES[k]}:{" "}
                        {formatDisplayDate(String(draft.values[k] ?? ""))}
                      </p>
                      {draft.meta[k].note && (
                        <p className="text-[13px] text-amber-800">
                          {draft.meta[k].note}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleConfirmAssumed(k)}
                      className="rounded-xl bg-brand-teal text-white font-bold px-4 py-2 min-h-[56px] text-[16px] hover:bg-teal-800 transition-colors"
                    >
                      ✓ Sahi hai / Confirm
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {missingFields.length > 0 && (
            <div>
              <p className="font-semibold text-[15px] text-gray-700">
                Missing fields:{" "}
                {missingFields.map((k) => FIELD_DISPLAY_NAMES[k]).join(", ")}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Voice / text single-field correction bar */}
      <div className="rounded-2xl bg-white border border-brand-border px-4 py-4 space-y-3">
        <p className="font-bold text-[16px] text-brand-text">
          Kuch badalna hai? Bolein ya likhein (e.g. &ldquo;Weight 56 kilo hai&rdquo;)
        </p>
        <div className="flex items-center gap-2">
          {speechAvailable && (
            <button
              type="button"
              onClick={handleToggleMic}
              aria-label={isListening ? "Stop correction mic" : "Speak correction"}
              aria-pressed={isListening}
              className={[
                "rounded-xl min-w-[56px] min-h-[56px] flex items-center justify-center shrink-0",
                isListening
                  ? "bg-brand-error text-white"
                  : "bg-teal-50 border border-teal-300 text-teal-800",
              ].join(" ")}
            >
              {isListening ? "■" : "🎤"}
            </button>
          )}
          <input
            type="text"
            value={correctionInput}
            onChange={(e) => setCorrectionInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleCorrectionSubmit();
              }
            }}
            placeholder="e.g. Weight 56 kilo hai"
            aria-label="Correction input"
            className="flex-1 min-w-0 rounded-xl border border-brand-border bg-white px-4 py-3 min-h-[56px] text-[18px] focus:outline-none focus:ring-2 focus:ring-teal-700"
          />
          <button
            type="button"
            disabled={!correctionInput.trim()}
            onClick={() => handleCorrectionSubmit()}
            className="rounded-xl bg-brand-teal text-white font-bold px-5 min-h-[56px] text-[16px] disabled:opacity-40"
          >
            Update
          </button>
        </div>

        {correctionFeedback && (
          <div className="space-y-2" aria-live="polite">
            <p className="text-[16px] font-medium text-teal-900 bg-teal-50 border border-teal-200 rounded-xl px-3 py-2">
              {correctionFeedback.text}
            </p>
            {correctionFeedback.chips && (
              <div className="flex flex-wrap gap-2">
                {correctionFeedback.chips.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    aria-label={`Edit ${c.label}`}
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
                    className="rounded-full border border-teal-700 bg-teal-50 px-4 py-2 min-h-[56px] text-[16px] font-semibold text-teal-900"
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* All field cards with Change button & inline editor */}
      <div className="space-y-3">
        {FIELD_ORDER.map((key) => {
          const isEditing = editingField === key;
          const isAssumed = draft.meta[key].status === "assumed";
          return (
            <div
              key={key}
              className={
                isAssumed
                  ? "rounded-2xl ring-2 ring-amber-400"
                  : undefined
              }
            >
              <FieldCard
                fieldKey={key}
                value={draft.values[key]}
                meta={draft.meta[key]}
              />
              <div className="px-4 pb-3 -mt-2 bg-white rounded-b-2xl border-x border-b border-brand-border">
                {!isEditing ? (
                  <button
                    type="button"
                    onClick={() => setEditingField(key)}
                    className="rounded-xl border border-gray-300 bg-gray-50 px-4 py-2 min-h-[56px] text-[16px] font-semibold text-teal-800 hover:bg-teal-50 hover:border-teal-700 transition-colors"
                  >
                    ✏️ Change / Badlein
                  </button>
                ) : (
                  <FieldEditor
                    fieldKey={key}
                    currentValue={draft.values[key]}
                    onSave={(val, status, note) =>
                      handleSaveFieldEdit(key, val, status, note)
                    }
                    onCancel={() => setEditingField(null)}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Explicit Save button */}
      <div className="space-y-3 pt-2">
        {!canSave && (
          <p className="text-[15px] font-medium text-amber-800 text-center">
            {!hasWomanName
              ? "Save karne ke liye Mahila ka Naam zaroori hai."
              : !allAssumedConfirmed
              ? "Upar diye gaye assumed dates ko pehle confirm karein."
              : "Sab zaroori fields bharein."}
          </p>
        )}

        <button
          type="button"
          disabled={!canSave}
          onClick={() => onConfirmSave(draft)}
          className={[
            "w-full rounded-2xl px-6 py-4 min-h-[64px] font-bold text-[20px] text-white transition-colors",
            "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-teal-700",
            canSave
              ? "bg-brand-teal hover:bg-teal-800 active:scale-[0.99]"
              : "bg-gray-300 text-gray-500 cursor-not-allowed",
          ].join(" ")}
        >
          Sahi hai, save karein
        </button>

        <button
          type="button"
          onClick={onBackToChat}
          className="w-full rounded-xl border border-gray-300 bg-white px-6 py-4 min-h-[56px] text-[18px] font-semibold text-gray-700 hover:border-teal-700 hover:bg-teal-50 transition-colors"
        >
          ← Wapas / Back to Chat
        </button>
      </div>
    </section>
  );
}

