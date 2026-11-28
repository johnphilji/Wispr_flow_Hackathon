/**
 * /visit – Calm, thumb-friendly 3-step voice experience with Household Continuity:
 * - Reads optional ?householdId=... to show previous confirmed visit & pending follow-ups
 * - Step 1: Bolo (Mic Orb, auto-growing TranscriptBox, Demo narrations BottomSheet)
 * - Step 2: Poocho (Progress strip + BottomSheet/side panel FieldCards + ChatThread)
 * - Step 3: Pakki karo (Grouped ConfirmScreen + Change Comparison + Follow-up + Explicit Save)
 */

"use client";

import React, { Suspense, useEffect, useRef, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { MicButton, type MicState } from "@/components/MicButton";
import { TranscriptBox } from "@/components/TranscriptBox";
import { FieldCard } from "@/components/FieldCard";
import { ChatThread } from "@/components/ChatThread";
import { ConfirmScreen } from "@/components/ConfirmScreen";
import {
  BottomSheet,
  Button,
  Card,
  Chip,
  Icon,
  Stepper,
  type StepIndex,
} from "@/components/ui";
import { DEMO_NARRATIONS } from "@/data/demo-narrations";
import { getLangOption } from "@/lib/lang";
import { getTranslations, useAppLang } from "@/lib/i18n";
import {
  createRecognizer,
  isSpeechSupported,
  nextInputModeOnEdit,
  UNSUPPORTED_BROWSER_MESSAGE,
  type RecognizerController,
} from "@/lib/speech";
import { extractDraft, FIELD_ORDER } from "@/lib/extract";
import {
  QUESTION_ORDER,
  start as startDialogue,
  handleAnswer as handleDialogueAnswer,
  type ChatMessage,
  type DialogueState,
} from "@/lib/dialogue";
import { saveRecord } from "@/lib/storage";
import {
  findOrCreateHousehold,
  getHousehold,
  getPreviousConfirmedVisit,
} from "@/lib/households";
import {
  createFollowUp,
  getPendingFollowUps,
  updateFollowUpStatus,
} from "@/lib/followups";
import { formatDisplayDate } from "@/lib/dates";
import type {
  FieldKey,
  FollowUpAction,
  HouseholdProfile,
  InputMode,
  VisitDraft,
  VisitRecord,
} from "@/lib/types";

const DRAFT_STORAGE_KEY = "asha.draft";

function VisitFlowInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const householdIdParam = searchParams.get("householdId") ?? "";

  const [lang] = useAppLang();
  const t = getTranslations(lang);

  const [household, setHousehold] = useState<HouseholdProfile | null>(null);
  const [previousVisit, setPreviousVisit] = useState<VisitRecord | null>(null);
  const [pendingFollowUps, setPendingFollowUps] = useState<FollowUpAction[]>([]);

  const [speechSupported, setSpeechSupported] = useState<boolean>(true);
  const [micState, setMicState] = useState<MicState>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [transcript, setTranscript] = useState<string>("");
  const [interimText, setInterimText] = useState<string>("");
  const [inputMode, setInputMode] = useState<InputMode | null>(null);

  const [step, setStep] = useState<StepIndex>(1);
  const [demoSheetOpen, setDemoSheetOpen] = useState(false);
  const [fieldsSheetOpen, setFieldsSheetOpen] = useState(false);

  const [dialogueState, setDialogueState] = useState<DialogueState | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [highlightedKey, setHighlightedKey] = useState<FieldKey | null>(null);

  const recognizerRef = useRef<RecognizerController | null>(null);
  const transcriptRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setSpeechSupported(isSpeechSupported());
    if (householdIdParam) {
      const h = getHousehold(householdIdParam);
      setHousehold(h);
      if (h) {
        setPreviousVisit(getPreviousConfirmedVisit(h.id));
        setPendingFollowUps(getPendingFollowUps(h.id));
      }
    }
    return () => {
      recognizerRef.current?.abort();
      recognizerRef.current = null;
    };
  }, [householdIdParam]);

  const handleStartMic = useCallback(() => {
    if (!isSpeechSupported()) {
      setMicState("error");
      setErrorMsg(UNSUPPORTED_BROWSER_MESSAGE);
      return;
    }

    setErrorMsg(null);
    recognizerRef.current?.abort();

    const controller = createRecognizer({
      lang,
      onInterim: (text) => setInterimText(text),
      onFinal: (finalChunk) => {
        setTranscript((prev) => {
          const trimmedPrev = prev.trim();
          return trimmedPrev ? `${trimmedPrev} ${finalChunk}` : finalChunk;
        });
        setInputMode((prevMode) =>
          prevMode === "simulated"
            ? "simulated"
            : prevMode === "microphone_edited"
            ? "microphone_edited"
            : "microphone"
        );
      },
      onError: (friendlyMessage) => {
        setMicState("error");
        setErrorMsg(friendlyMessage);
        setInterimText("");
      },
      onEnd: () => {
        setMicState((prev) => (prev === "listening" ? "idle" : prev));
        setInterimText("");
      },
    });

    recognizerRef.current = controller;
    setMicState("listening");
    controller.start();
  }, [lang]);

  const handleStopMic = useCallback(() => {
    recognizerRef.current?.stop();
    setMicState("idle");
    setInterimText("");
  }, []);

  function handleTranscriptChange(newValue: string) {
    setTranscript(newValue);
    setInputMode((prev) => nextInputModeOnEdit(prev, newValue));
  }

  function handleClear() {
    recognizerRef.current?.abort();
    setMicState("idle");
    setErrorMsg(null);
    setTranscript("");
    setInterimText("");
    setInputMode(null);
  }

  function handleSelectDemo(text: string) {
    recognizerRef.current?.abort();
    setMicState("idle");
    setErrorMsg(null);
    setInterimText("");
    setTranscript(text);
    setInputMode("simulated");
    setDemoSheetOpen(false);
  }

  function handleContinueToStep2() {
    if (!transcript.trim()) return;
    recognizerRef.current?.abort();
    setMicState("idle");
    setInterimText("");

    const finalMode: InputMode = inputMode ?? "typed";
    setInputMode(finalMode);

    const trimmed = transcript.trim();
    const { values, meta } = extractDraft(trimmed, lang);

    // If opened from an existing household profile and name wasn't repeated, carry profile name
    if (household && !values.woman_name) {
      values.woman_name = household.name;
      meta.woman_name = {
        status: "confirmed",
        note: "From household profile",
      };
    }

    const visitDraft: VisitDraft = {
      transcript: trimmed,
      input_mode: finalMode,
      lang,
      values,
      meta,
      household_id: household?.id,
    };

    try {
      sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(visitDraft));
    } catch {
      // Ignore storage errors
    }

    const started = startDialogue(visitDraft);
    setDialogueState(started.state);
    setChatMessages(started.messages);
    setStep(2);
  }

  function handleChatAnswer(utterance: string) {
    if (!dialogueState) return;
    const prevDraft = dialogueState.draft;
    const res = handleDialogueAnswer(dialogueState, utterance);
    setDialogueState(res.state);
    setChatMessages((prev) => [...prev, ...res.messages]);

    const changed = QUESTION_ORDER.find(
      (k) => res.state.draft.values[k] !== prevDraft.values[k]
    );
    if (changed) {
      setHighlightedKey(changed);
      setTimeout(() => setHighlightedKey(null), 2000);
    }

    try {
      sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(res.state.draft));
    } catch {
      // Ignore storage errors
    }
  }

  const langOption = getLangOption(lang);
  const canContinue = transcript.trim().length > 0;
  const activeDraft = dialogueState?.draft;

  const answeredCount = activeDraft
    ? QUESTION_ORDER.filter((k) => activeDraft.meta[k].status !== "missing")
        .length
    : 0;
  const totalQuestions = QUESTION_ORDER.length;
  const progressPct = Math.round((answeredCount / totalQuestions) * 100);

  return (
    <>
      <AppHeader
        title={household ? `${t.visit.headerTitle}: ${household.name}` : t.visit.headerTitle}
        subtitle={langOption.label}
        showBack
        showHome
      />

      <main className="max-w-4xl mx-auto px-5 pt-5 pb-12 space-y-5 screen-enter">
        <div className="max-w-[480px] mx-auto">
          <Stepper currentStep={step} />
        </div>

        {/* Household Continuity Context Banner (when opened from a household) */}
        {household && (previousVisit || pendingFollowUps.length > 0) && step < 3 && (
          <div className="max-w-[480px] mx-auto space-y-3">
            {previousVisit && (
              <Card className="bg-surface space-y-1.5">
                <p className="text-caption font-bold text-primary-ink uppercase tracking-wide">
                  Previous confirmed visit ·{" "}
                  {formatDisplayDate(
                    previousVisit.values?.visit_date ?? previousVisit.visit_date
                  )}
                </p>
                <p className="text-secondary text-ink">
                  Month: {previousVisit.values?.pregnancy_month ?? "—"} · Weight:{" "}
                  {previousVisit.values?.weight_kg !== undefined
                    ? `${previousVisit.values.weight_kg} kg`
                    : "—"}{" "}
                  · Hb:{" "}
                  {previousVisit.values?.hemoglobin === "not_recorded"
                    ? "Not recorded"
                    : previousVisit.values?.hemoglobin ?? "—"}
                </p>
              </Card>
            )}

            {pendingFollowUps.length > 0 && (
              <Card className="bg-[#FCEFD2]/45 border-[#7A4B00]/30 space-y-2.5">
                <p className="text-secondary font-bold text-[#7A4B00]">
                  Pending follow-ups ({pendingFollowUps.length})
                </p>
                <div className="space-y-2">
                  {pendingFollowUps.map((f) => (
                    <div
                      key={f.id}
                      className="flex flex-wrap items-center justify-between gap-2 bg-surface rounded-input p-2.5 border border-line"
                    >
                      <span className="text-caption font-semibold text-ink">
                        {f.title}
                      </span>
                      <div className="flex gap-1.5">
                        <Chip
                          onClick={() => {
                            updateFollowUpStatus(f.id, "completed");
                            setPendingFollowUps(getPendingFollowUps(household.id));
                          }}
                        >
                          Completed
                        </Chip>
                        <Chip
                          onClick={() => {
                            updateFollowUpStatus(f.id, "not_completed");
                            setPendingFollowUps(getPendingFollowUps(household.id));
                          }}
                        >
                          Not done
                        </Chip>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        )}

        {/* ── STEP 1 ─────────────────────────────────────────────────────── */}
        {step === 1 && (
          <div className="max-w-[480px] mx-auto space-y-5">
            <h2 className="text-h1 text-ink">{t.visit.step1Title}</h2>

            <Card className="space-y-2 bg-bg-deep/55">
              <p className="text-secondary text-ink">{t.visit.step1Hint}</p>
              <button
                type="button"
                onClick={() => setDemoSheetOpen(true)}
                className="inline-flex items-center min-h-[48px] text-secondary font-bold text-primary-ink underline hover:text-primary-press"
              >
                {t.visit.tryExample}
              </button>
            </Card>

            {(!speechSupported || errorMsg) && (
              <div
                role="alert"
                className="rounded-card bg-[#FBE0D8] border border-[#8A2E14]/30 p-4 space-y-3"
              >
                <div className="flex items-start gap-2.5 text-[#8A2E14]">
                  <Icon name="warning" size={20} className="shrink-0 mt-0.5" />
                  <p className="text-secondary font-semibold">
                    {errorMsg ?? UNSUPPORTED_BROWSER_MESSAGE}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => transcriptRef.current?.focus()}
                >
                  {t.visit.typeInstead}
                </Button>
              </div>
            )}

            <TranscriptBox
              value={transcript}
              interimText={interimText}
              onChange={handleTranscriptChange}
              isListening={micState === "listening"}
              isSimulated={inputMode === "simulated"}
              textareaRef={transcriptRef}
            />

            <div
              className="sticky bottom-0 z-10 bg-bg/95 border-t border-line pt-4 pb-3 space-y-4 -mx-5 px-5"
              style={{
                paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
              }}
            >
              <div className="flex justify-center">
                <MicButton
                  state={micState}
                  onStart={handleStartMic}
                  onStop={handleStopMic}
                  disabled={!speechSupported}
                />
              </div>

              <div className="flex items-center gap-2">
                {transcript.length > 0 && (
                  <Button variant="ghost" size="lg" onClick={handleClear}>
                    {t.visit.clear}
                  </Button>
                )}
                <Button
                  size="lg"
                  fullWidth
                  disabled={!canContinue}
                  onClick={handleContinueToStep2}
                >
                  {t.visit.continueBtn}
                </Button>
              </div>
            </div>

            <BottomSheet
              open={demoSheetOpen}
              onClose={() => setDemoSheetOpen(false)}
              title={t.visit.demoSheetTitle}
            >
              <div className="space-y-3">
                <p className="text-caption font-semibold text-[#7A4B00] bg-[#FCEFD2] rounded-input px-3 py-2">
                  {t.visit.demoSheetBanner}
                </p>
                {DEMO_NARRATIONS.map((demo) => (
                  <button
                    key={demo.id}
                    type="button"
                    onClick={() => handleSelectDemo(demo.text)}
                    className="w-full text-left rounded-card border border-line bg-surface p-4 min-h-[56px] hover:border-primary hover:bg-primary-tint/30 press-feedback space-y-1"
                  >
                    <p className="text-body font-bold text-primary-ink">
                      {demo.label}
                    </p>
                    <p className="text-caption text-ink-soft">{demo.subtitle}</p>
                    <p className="text-secondary text-ink">{demo.text}</p>
                  </button>
                ))}
              </div>
            </BottomSheet>
          </div>
        )}

        {/* ── STEP 2 ─────────────────────────────────────────────────────── */}
        {step === 2 && activeDraft && dialogueState && (
          <section
            aria-label="Follow-up dialogue and live fields"
            className="space-y-4"
          >
            <div className="max-w-[480px] mx-auto md:max-w-none">
              <button
                type="button"
                onClick={() => setFieldsSheetOpen(true)}
                className="w-full md:pointer-events-none flex items-center justify-between gap-3 rounded-card bg-surface border border-line px-4 py-3 min-h-[56px] shadow-soft text-left press-feedback"
              >
                <div className="flex items-center gap-3">
                  <svg
                    width="36"
                    height="36"
                    viewBox="0 0 36 36"
                    aria-hidden="true"
                    className="shrink-0 -rotate-90"
                  >
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="#E8DDCB"
                      strokeWidth="4"
                    />
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="#2C7A6E"
                      strokeWidth="4"
                      strokeDasharray={88}
                      strokeDashoffset={88 - (88 * progressPct) / 100}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div>
                    <p className="text-body font-bold text-ink">
                      {t.visit.progressLabel(answeredCount, totalQuestions)}
                    </p>
                    <p className="text-caption text-ink-soft md:hidden">
                      {t.visit.tapToViewFields}
                    </p>
                  </div>
                </div>

                {activeDraft.input_mode === "simulated" && (
                  <span className="rounded-full bg-[#FCEFD2] text-[#7A4B00] px-3 py-1 text-caption font-semibold shrink-0">
                    {t.visit.simulatedChip}
                  </span>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <ChatThread
                messages={chatMessages}
                lang={lang}
                done={dialogueState.done}
                onSendAnswer={handleChatAnswer}
                onProceedToConfirm={() => setStep(3)}
              />

              <div className="hidden md:block space-y-3">
                {FIELD_ORDER.map((key) => (
                  <FieldCard
                    key={key}
                    fieldKey={key}
                    value={activeDraft.values[key]}
                    meta={activeDraft.meta[key]}
                    highlighted={highlightedKey === key}
                  />
                ))}
              </div>
            </div>

            <div className="max-w-[480px] mx-auto md:max-w-none">
              <Button variant="ghost" fullWidth onClick={() => setStep(1)}>
                {t.visit.backToEditNarration}
              </Button>
            </div>

            <BottomSheet
              open={fieldsSheetOpen}
              onClose={() => setFieldsSheetOpen(false)}
              title={t.visit.extractedSheetTitle}
              subtitle={t.visit.progressLabel(answeredCount, totalQuestions)}
            >
              <div className="space-y-3 max-h-[60dvh] overflow-y-auto pr-1">
                {FIELD_ORDER.map((key) => (
                  <FieldCard
                    key={key}
                    fieldKey={key}
                    value={activeDraft.values[key]}
                    meta={activeDraft.meta[key]}
                    highlighted={highlightedKey === key}
                  />
                ))}
              </div>
            </BottomSheet>
          </section>
        )}

        {/* ── STEP 3 ─────────────────────────────────────────────────────── */}
        {step === 3 && activeDraft && (
          <div className="max-w-[480px] mx-auto">
            <ConfirmScreen
              draft={activeDraft}
              previousVisit={previousVisit}
              onUpdateDraft={(updated) => {
                setDialogueState((prev) =>
                  prev ? { ...prev, draft: updated } : prev
                );
                try {
                  sessionStorage.setItem(
                    DRAFT_STORAGE_KEY,
                    JSON.stringify(updated)
                  );
                } catch {
                  // Ignore storage errors
                }
              }}
              onConfirmSave={(finalDraft) => {
                const womanName = finalDraft.values.woman_name?.trim() ?? "Household";
                const profile = findOrCreateHousehold(womanName, {
                  isDemo: finalDraft.input_mode === "simulated",
                });
                const saved = saveRecord({
                  ...finalDraft,
                  household_id: profile.id,
                });

                // Carry forward confirmed next_visit as a follow-up action
                if (
                  finalDraft.values.next_visit &&
                  finalDraft.meta.next_visit.status === "confirmed"
                ) {
                  createFollowUp({
                    household_id: profile.id,
                    visit_id: saved.id,
                    title: "Next scheduled visit",
                    due_date: finalDraft.values.next_visit,
                    due_date_raw: finalDraft.meta.next_visit.source_phrase,
                    date_ambiguous: false,
                  });
                }

                try {
                  sessionStorage.removeItem(DRAFT_STORAGE_KEY);
                } catch {
                  // Ignore storage errors
                }
                router.push(`/registers/${saved.id}`);
              }}
              onBackToChat={() => setStep(2)}
            />
          </div>
        )}
      </main>
    </>
  );
}

export default function VisitPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-bg flex items-center justify-center text-body text-ink-soft">
          Loading…
        </div>
      }
    >
      <VisitFlowInner />
    </Suspense>
  );
}
