/**
 * FollowUpPanel – Displays follow-up actions for a household, allows marking
 * completed / pending / not_completed, and creating the next follow-up via
 * speech or manual entry with explicit date ambiguity clarification.
 */

"use client";

import React, { useState, useRef, useEffect } from "react";
import type { FollowUpAction, FollowUpStatus } from "@/lib/types";
import {
  createFollowUp,
  parseFollowUpFromSpeech,
  updateFollowUpStatus,
} from "@/lib/followups";
import { formatDisplayDate } from "@/lib/dates";
import { useAppLang } from "@/lib/i18n";
import {
  createRecognizer,
  isSpeechSupported,
  type RecognizerController,
} from "@/lib/speech";
import { Button, Card, Chip, Icon } from "./ui";

interface FollowUpPanelProps {
  householdId: string;
  visitId?: string;
  actions: FollowUpAction[];
  onRefresh: () => void;
}

export function FollowUpPanel({
  householdId,
  visitId,
  actions,
  onRefresh,
}: FollowUpPanelProps) {
  const [lang] = useAppLang();
  const [text, setText] = useState("");
  const [dateInput, setDateInput] = useState("");
  const [clarification, setClarification] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [speechAvailable, setSpeechAvailable] = useState(false);

  const recognizerRef = useRef<RecognizerController | null>(null);

  useEffect(() => {
    setSpeechAvailable(isSpeechSupported());
    return () => {
      recognizerRef.current?.abort();
    };
  }, []);

  function handleStatusChange(id: string, status: FollowUpStatus) {
    updateFollowUpStatus(id, status);
    onRefresh();
  }

  function handleToggleMic() {
    if (isListening) {
      recognizerRef.current?.stop();
      setIsListening(false);
      return;
    }
    recognizerRef.current?.abort();
    const controller = createRecognizer({
      lang,
      onInterim: (t) => {
        if (t) setText(t);
      },
      onFinal: (finalChunk) => {
        if (finalChunk) {
          setText(finalChunk);
          recognizerRef.current?.stop();
          setIsListening(false);
          const parsed = parseFollowUpFromSpeech(finalChunk);
          if (parsed.due_date) {
            setDateInput(parsed.due_date);
            setClarification(null);
          } else if (parsed.date_ambiguous) {
            setClarification(parsed.clarification_question ?? null);
          }
        }
      },
      onError: () => setIsListening(false),
      onEnd: () => setIsListening(false),
    });
    recognizerRef.current = controller;
    setIsListening(true);
    controller.start();
  }

  function handleAddFollowUp(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    const parsed = parseFollowUpFromSpeech(trimmed);
    const resolvedDate = dateInput || parsed.due_date;

    // Never silently assume an ambiguous date — ask worker to pick exact date
    if (!resolvedDate && parsed.date_ambiguous) {
      setClarification(
        parsed.clarification_question ??
          "Kripaya pakki taareekh chunein (exact date required)."
      );
      return;
    }

    createFollowUp({
      household_id: householdId,
      visit_id: visitId,
      title: trimmed,
      due_date: resolvedDate,
      due_date_raw: parsed.due_date_raw,
      date_ambiguous: false,
    });
    setText("");
    setDateInput("");
    setClarification(null);
    onRefresh();
  }

  return (
    <Card className="space-y-4">
      <div>
        <h3 className="text-h2 font-bold text-ink">
          {lang === "en"
            ? "Follow-up actions"
            : lang === "mr"
            ? "पुढील कामे (Follow-up)"
            : "Agle kaam / Follow-ups"}
        </h3>
      </div>

      {actions.length === 0 ? (
        <p className="text-secondary text-ink-soft">
          {lang === "en"
            ? "No follow-up actions recorded yet."
            : lang === "mr"
            ? "अजून कोणतेही पुढील काम नोंदवलेले नाही."
            : "Abhi koi follow-up darj nahi hai."}
        </p>
      ) : (
        <ul className="space-y-3">
          {actions.map((act) => (
            <li
              key={act.id}
              className="rounded-input border border-line bg-bg p-3.5 space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-body font-bold text-ink">{act.title}</p>
                  {act.due_date && (
                    <p className="text-caption text-ink-soft">
                      Due: {formatDisplayDate(act.due_date)}
                    </p>
                  )}
                </div>
                <span
                  className={[
                    "rounded-full px-3 py-1 text-caption font-semibold",
                    act.status === "completed"
                      ? "bg-[var(--green-soft)] text-[var(--green-dk)]"
                      : act.status === "not_completed"
                      ? "bg-[var(--red-soft)] text-[var(--red-dk)]"
                      : "bg-[var(--amber-soft)] text-[var(--amber-dk)]",
                  ].join(" ")}
                >
                  {act.status === "completed"
                    ? lang === "en"
                      ? "Completed"
                      : lang === "mr"
                      ? "पूर्ण"
                      : "Poora hua"
                    : act.status === "not_completed"
                    ? lang === "en"
                      ? "Not completed"
                      : lang === "mr"
                      ? "नाही झाले"
                      : "Nahi hua"
                    : lang === "en"
                    ? "Pending"
                    : lang === "mr"
                    ? "बाकी"
                    : "Baaki"}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <Chip
                  selected={act.status === "completed"}
                  onClick={() => handleStatusChange(act.id, "completed")}
                >
                  {lang === "en" ? "Completed" : lang === "mr" ? "पूर्ण" : "Poora hua"}
                </Chip>
                <Chip
                  selected={act.status === "pending"}
                  onClick={() => handleStatusChange(act.id, "pending")}
                >
                  {lang === "en" ? "Pending" : lang === "mr" ? "बाकी" : "Baaki"}
                </Chip>
                <Chip
                  selected={act.status === "not_completed"}
                  onClick={() => handleStatusChange(act.id, "not_completed")}
                >
                  {lang === "en" ? "Not completed" : lang === "mr" ? "नाही झाले" : "Nahi hua"}
                </Chip>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Create next follow-up (voice or manual) */}
      <form onSubmit={handleAddFollowUp} className="space-y-3 pt-2 border-t border-line">
        <p className="text-secondary font-bold text-ink">
          {lang === "en"
            ? "Add next follow-up (speak or type)"
            : lang === "mr"
            ? "पुढील काम जोडा (बोला किंवा लिहा)"
            : "Agla follow-up jodein (bolein ya likhein)"}
        </p>

        <div className="flex items-center gap-2">
          {speechAvailable && (
            <button
              type="button"
              onClick={handleToggleMic}
              aria-label={isListening ? "Stop mic" : "Speak follow-up"}
              aria-pressed={isListening}
              className={[
                "rounded-full min-w-[56px] min-h-[56px] flex items-center justify-center shrink-0 press-feedback",
                isListening
                  ? "bg-rec text-white"
                  : "bg-primary-tint text-primary-ink border border-primary/30",
              ].join(" ")}
            >
              <Icon name={isListening ? "stop" : "mic"} size={22} />
            </button>
          )}
          <input
            type="text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setClarification(null);
            }}
            placeholder={
              lang === "en"
                ? "e.g. Check Hb next week"
                : lang === "mr"
                ? "उदा. पुढच्या आठवड्यात Hb तपासा"
                : "Jaise: Agle hafte Hb check karwana hai"
            }
            aria-label="Follow-up action description"
            className="flex-1 min-w-0 rounded-input border border-line bg-surface-raised px-4 py-3 min-h-[56px] text-body text-ink focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {clarification && (
          <p
            role="alert"
            className="text-caption font-semibold text-[var(--amber-dk)] bg-[var(--amber-soft)] rounded-input px-3 py-2"
          >
            {clarification}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={dateInput}
            onChange={(e) => {
              setDateInput(e.target.value);
              setClarification(null);
            }}
            aria-label="Follow-up due date"
            className="flex-1 min-w-[160px] rounded-input border border-line bg-surface-raised px-4 py-3 min-h-[56px] text-body text-ink focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <Button type="submit" size="md" disabled={!text.trim()}>
            {lang === "en"
              ? "+ Add follow-up"
              : lang === "mr"
              ? "+ काम जोडा"
              : "+ Follow-up jodein"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

