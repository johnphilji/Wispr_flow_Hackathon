/**
 * /visit – Live Register (Step 1) + Follow-up Clarification (Step 2) + Confirm (Step 3).
 * Uses deterministic reconcile(state, event) for live field extraction, self-corrections,
 * temporal grounding, and provenance.
 */

"use client";

import React, { Suspense, useEffect, useRef, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell, TopBar } from "@/components/AppShell";
import { PrivacySheet } from "@/components/PrivacySheet";
import { MicButton, type MicState } from "@/components/MicButton";
import { HighlightedTranscript } from "@/components/live/HighlightedTranscript";
import { LiveRecord } from "@/components/live/LiveRecord";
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
import { ASR_TIMELINES, replay, type AsrTimeline } from "@/data/asr-timelines";
import { getLangOption } from "@/lib/lang";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { useOnlineStatus } from "@/lib/pwa";
import {
  createRecognizer,
  isSpeechSupported,
  UNSUPPORTED_BROWSER_MESSAGE,
  type RecognizerController,
} from "@/lib/speech";
import { FIELD_ORDER } from "@/lib/extract";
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
  listHouseholds,
} from "@/lib/households";
import {
  createFollowUp,
  getPendingFollowUps,
  updateFollowUpStatus,
} from "@/lib/followups";
import { formatDisplayDate, todayISO } from "@/lib/dates";
import {
  createInitialLiveState,
  lockField,
  reconcile,
  resolveAmbiguity,
} from "@/lib/live/reconcile";
import { liveStateToVisitDraft } from "@/lib/live/bridge";
import { deriveOpenLoopItems, evaluateLoopClosures } from "@/lib/live/loopCloser";
import type { LiveField, LiveState } from "@/lib/live/types";
import type {
  FieldKey,
  FollowUpAction,
  HouseholdProfile,
  InputMode,
  VisitRecord,
} from "@/lib/types";
import { recordHref } from "@/lib/routes";

const DRAFT_STORAGE_KEY = "asha.draft";

function VisitFlowInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const householdIdParam = searchParams.get("householdId") ?? "";

  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const online = useOnlineStatus();
  const [saveError, setSaveError] = useState<string | null>(null);
  const [refDate] = useState(() => todayISO());

  const [household, setHousehold] = useState<HouseholdProfile | null>(null);
  const [allHouseholds, setAllHouseholds] = useState<HouseholdProfile[]>([]);
  const [newHouseholdName, setNewHouseholdName] = useState("");
  const [addingHousehold, setAddingHousehold] = useState(false);
  const [previousVisit, setPreviousVisit] = useState<VisitRecord | null>(null);
  const [pendingFollowUps, setPendingFollowUps] = useState<FollowUpAction[]>([]);

  const [speechSupported, setSpeechSupported] = useState<boolean>(true);
  const [micState, setMicState] = useState<MicState>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [liveState, setLiveState] = useState<LiveState>(() =>
    createInitialLiveState(todayISO())
  );
  const [inputMode, setInputMode] = useState<InputMode | null>(null);
  const [isReplaying, setIsReplaying] = useState(false);

  const [step, setStep] = useState<StepIndex>(1);
  const [demoSheetOpen, setDemoSheetOpen] = useState(false);
  const [fieldsSheetOpen, setFieldsSheetOpen] = useState(false);
  const [privacySheetOpen, setPrivacySheetOpen] = useState(false);

  const [dialogueState, setDialogueState] = useState<DialogueState | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [highlightedKey, setHighlightedKey] = useState<FieldKey | null>(null);
  const [confirmedCloseIds, setConfirmedCloseIds] = useState<string[]>([]);

  const recognizerRef = useRef<RecognizerController | null>(null);
  const cancelReplayRef = useRef<(() => void) | null>(null);
  const transcriptRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setSpeechSupported(isSpeechSupported());
    setAllHouseholds(listHouseholds());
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
      cancelReplayRef.current?.();
      cancelReplayRef.current = null;
    };
  }, [householdIdParam]);

  const handleStartMic = useCallback(() => {
    if (!isSpeechSupported()) {
      setMicState("error");
      setErrorMsg(UNSUPPORTED_BROWSER_MESSAGE);
      return;
    }

    cancelReplayRef.current?.();
    setIsReplaying(false);
    setErrorMsg(null);
    recognizerRef.current?.abort();

    const controller = createRecognizer({
      lang,
      onInterim: () => {},
      onFinal: () => {},
      onEvent: (ev) => {
        setInputMode((prev) =>
          prev === "simulated"
            ? "simulated"
            : prev === "microphone_edited"
            ? "microphone_edited"
            : "microphone"
        );
        setLiveState((prev) => reconcile(prev, ev, refDate));
      },
      onError: (friendlyMessage) => {
        setMicState("error");
        setErrorMsg(friendlyMessage);
      },
      onEnd: () => {
        setMicState((prev) => (prev === "listening" ? "idle" : prev));
      },
    });

    recognizerRef.current = controller;
    setMicState("listening");
    controller.start();
  }, [lang, refDate]);

  const handleStopMic = useCallback(() => {
    recognizerRef.current?.stop();
    setMicState("idle");
  }, []);

  function handleManualTextChange(newText: string) {
    cancelReplayRef.current?.();
    setIsReplaying(false);
    setInputMode((prev) => {
      if (prev === "simulated") return "simulated";
      if (prev === "microphone" || prev === "microphone_edited") {
        return "microphone_edited";
      }
      return newText.trim() ? "typed" : null;
    });
    const fresh = createInitialLiveState(refDate);
    setLiveState(
      newText.trim()
        ? reconcile(fresh, { kind: "final", text: newText, t: 0 }, refDate)
        : fresh
    );
  }

  function handleClear() {
    recognizerRef.current?.abort();
    cancelReplayRef.current?.();
    setIsReplaying(false);
    setMicState("idle");
    setErrorMsg(null);
    setLiveState(createInitialLiveState(refDate));
    setInputMode(null);
  }

  function handleReplayTimeline(timeline: AsrTimeline) {
    recognizerRef.current?.abort();
    cancelReplayRef.current?.();
    setMicState("idle");
    setErrorMsg(null);
    setDemoSheetOpen(false);

    setLiveState(createInitialLiveState(refDate));
    setInputMode("simulated");
    setIsReplaying(true);

    const lastT = timeline.events[timeline.events.length - 1]?.t ?? 0;
    const cancel = replay(
      timeline.events,
      (ev) => {
        setLiveState((prev) => reconcile(prev, ev, refDate));
        if (ev.t >= lastT) {
          setIsReplaying(false);
        }
      },
      1.5
    );
    cancelReplayRef.current = cancel;
  }

  function handleContinueToStep2() {
    const fullText = [liveState.finalText, liveState.interimText]
      .filter(Boolean)
      .join(" ")
      .trim();
    if (!fullText) return;

    recognizerRef.current?.abort();
    cancelReplayRef.current?.();
    setIsReplaying(false);
    setMicState("idle");

    const finalMode: InputMode = inputMode ?? "typed";
    setInputMode(finalMode);

    const visitDraft = liveStateToVisitDraft(
      liveState,
      finalMode,
      lang,
      household?.id
    );

    if (household && !visitDraft.values.woman_name) {
      visitDraft.values.woman_name = household.name;
      visitDraft.meta.woman_name = {
        status: "confirmed",
        note: "From household profile",
      };
    }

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

  const hasTranscript =
    [liveState.finalText, liveState.interimText].filter(Boolean).join("").trim()
      .length > 0;
  const activeDraft = dialogueState?.draft;

  const answeredCount = activeDraft
    ? QUESTION_ORDER.filter((k) => activeDraft.meta[k].status !== "missing")
        .length
    : 0;
  const totalQuestions = QUESTION_ORDER.length;
  const progressPct = Math.round((answeredCount / totalQuestions) * 100);

  const openLoopItems = deriveOpenLoopItems(pendingFollowUps, previousVisit);
  const loopEval = evaluateLoopClosures(openLoopItems, liveState);

  useEffect(() => {
    if (step === 3) {
      setConfirmedCloseIds(
        loopEval.items
          .filter((i) => i.source === "followup" && i.tentativeClosed)
          .map((i) => i.id)
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  function handleSelectHousehold(id: string) {
    if (!id) {
      setHousehold(null);
      setPreviousVisit(null);
      setPendingFollowUps([]);
      return;
    }
    const found = allHouseholds.find((h) => h.id === id) ?? getHousehold(id);
    setHousehold(found ?? null);
    if (found) {
      setPreviousVisit(getPreviousConfirmedVisit(found.id));
      setPendingFollowUps(getPendingFollowUps(found.id));
    }
  }

  function handleAddHousehold() {
    const name = newHouseholdName.trim();
    if (!name) return;
    const created = findOrCreateHousehold(name);
    setAllHouseholds(listHouseholds());
    setHousehold(created);
    setPreviousVisit(getPreviousConfirmedVisit(created.id));
    setPendingFollowUps(getPendingFollowUps(created.id));
    setNewHouseholdName("");
    setAddingHousehold(false);
  }

  return (
    <AppShell>
      <TopBar
        title={
          household
            ? `${t.visit.headerTitle}: ${household.name}`
            : t.visit.headerTitle
        }
        showBack
        actions={
          <button
            type="button"
            onClick={() => setPrivacySheetOpen(true)}
            className="btn-ghost text-[13px] px-2 py-1.5"
          >
            {t.visitExtra.privacyBtn}
          </button>
        }
      />

      <main className="page-content space-y-5">
        <div className="space-y-1">
          <p className="label-caps">
            {t.nav.visits}
            {household ? (
              <>
                <span className="sep">/</span>
                {household.name}
              </>
            ) : null}
          </p>
          <h1 className="page-title">{t.visit.headerTitle}</h1>
        </div>

        <div className="max-w-xl mx-auto">
          <Stepper currentStep={step} />
        </div>

        {/* Household Selection Card (Step 1) */}
        {step === 1 && (
          <div className="card p-4 sm:p-5 space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-bold text-[15px] text-ink">
                  {t.visitExtra.householdLabel}
                </h2>
                <p className="text-[13px] text-ink-soft">
                  {t.visitExtra.householdHint}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddingHousehold((v) => !v)}
                className="btn-ghost text-[13px] shrink-0"
              >
                {addingHousehold ? t.visitExtra.cancelBtn : t.visitExtra.addHouseholdBtn}
              </button>
            </div>

            {addingHousehold ? (
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  className="input-field flex-1 min-w-0"
                  placeholder={t.visitExtra.newHouseholdPlaceholder}
                  value={newHouseholdName}
                  onChange={(e) => setNewHouseholdName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddHousehold();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={handleAddHousehold}
                  disabled={!newHouseholdName.trim()}
                  className="btn-primary px-4 shrink-0"
                >
                  {t.visitExtra.addBtn}
                </button>
              </div>
            ) : (
              <select
                aria-label={t.visitExtra.householdLabel}
                className="input-field max-w-full"
                value={household?.id ?? ""}
                onChange={(e) => handleSelectHousehold(e.target.value)}
              >
                <option value="">{t.visitExtra.autoDetectOption}</option>
                {allHouseholds.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                    {h.village ? ` (${h.village})` : ""}
                    {h.is_demo ? ` [${t.dashboard.demoBadge}]` : ""}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {/* Household Continuity Context Banner */}
        {household && (previousVisit || pendingFollowUps.length > 0) && step < 3 && (
          <div className="space-y-3 min-w-0">
            {previousVisit && (
              <Card className="bg-surface space-y-1.5">
                <p className="text-caption font-bold text-primary-ink uppercase tracking-wide">
                  {t.visitExtra.prevVisitPrefix} ·{" "}
                  {formatDisplayDate(
                    previousVisit.values?.visit_date ?? previousVisit.visit_date
                  )}
                </p>
                <p className="text-secondary text-ink break-words">
                  {t.fields.pregnancy_month}: {previousVisit.values?.pregnancy_month ?? "—"} ·{" "}
                  {t.fields.weight_kg}:{" "}
                  {previousVisit.values?.weight_kg !== undefined
                    ? `${previousVisit.values.weight_kg} kg`
                    : "—"}{" "}
                  · {t.fields.hemoglobin}:{" "}
                  {previousVisit.values?.hemoglobin === "not_recorded"
                    ? t.values.notChecked
                    : previousVisit.values?.hemoglobin ?? "—"}
                </p>
              </Card>
            )}

            {pendingFollowUps.length > 0 && (
              <Card className="bg-[var(--amber-soft)] border-[var(--amber-dk)]/30 space-y-2.5">
                <p className="text-secondary font-bold text-[var(--amber-dk)]">
                  {t.visitExtra.pendingFollowupsPrefix(pendingFollowUps.length)}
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
                          {t.visitExtra.completedChip}
                        </Chip>
                        <Chip
                          onClick={() => {
                            updateFollowUpStatus(f.id, "not_completed");
                            setPendingFollowUps(getPendingFollowUps(household.id));
                          }}
                        >
                          {t.visitExtra.notDoneChip}
                        </Chip>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        )}

        {/* ── STEP 1: LIVE REGISTER ──────────────────────────────────────── */}
        {step === 1 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-4 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-h1 text-ink">{t.visit.step1Title}</h2>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => handleReplayTimeline(ASR_TIMELINES[0])}
                  disabled={isReplaying}
                >
                  {isReplaying
                    ? t.visitExtra.replayingBtn
                    : t.visitExtra.replayBtn}
                </Button>
              </div>

              <Card className="space-y-2 bg-bg-deep/55">
                <p className="text-secondary text-ink">{t.visit.step1Hint}</p>
                <button
                  type="button"
                  onClick={() => setDemoSheetOpen(true)}
                  className="inline-flex items-center min-h-[44px] text-secondary font-bold text-primary-ink underline hover:text-primary-press text-left"
                >
                  {t.visit.tryExample}
                </button>
              </Card>

              {!online && (
                <div
                  role="status"
                  className="rounded-card bg-[var(--amber-soft)] border border-[var(--amber-dk)]/30 p-3.5 flex items-start gap-2.5 text-[var(--amber-dk)]"
                >
                  <Icon name="warning" size={18} className="shrink-0 mt-0.5" />
                  <p className="text-secondary font-semibold">{t.ops.offlineMicNote}</p>
                </div>
              )}

              {(!speechSupported || errorMsg) && (
                <div
                  role="alert"
                  className="rounded-card bg-[var(--red-soft)] border border-[var(--red-dk)]/30 p-4 space-y-3"
                >
                  <div className="flex items-start gap-2.5 text-[var(--red-dk)]">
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

              {/* Open items from last visit (Loop-Closing Moment) */}
              {loopEval.items.length > 0 && (
                <div className="card p-4 space-y-2.5" aria-live="polite">
                  <p className="text-[12px] font-bold uppercase tracking-wide text-ink">
                    {t.visitExtra.openFromLastTitle}
                  </p>
                  <ul className="space-y-2">
                    {loopEval.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-start justify-between gap-2 rounded-xl px-3 py-2 border text-[13px]"
                        style={{
                          borderColor: item.tentativeClosed ? "var(--green-dk)" : "var(--border)",
                          background: item.tentativeClosed ? "var(--green-soft)" : "var(--bg-base)",
                        }}
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <span aria-hidden="true" className="font-bold shrink-0">
                            {item.tentativeClosed ? "✓" : "○"}
                          </span>
                          <span
                            className={item.tentativeClosed ? "line-through font-medium" : "font-medium"}
                            style={{ color: "var(--text-primary)" }}
                          >
                            {item.title}
                          </span>
                        </div>
                        {item.tentativeClosed && item.matchedPhrase && (
                          <span className="badge badge-green shrink-0">
                            &ldquo;{item.matchedPhrase}&rdquo;
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                  {micState !== "listening" && hasTranscript && loopEval.remainingText && (
                    <p
                      className="text-[13px] font-semibold rounded-xl px-3 py-2"
                      style={{ background: "var(--amber-soft)", color: "var(--amber-dk)" }}
                    >
                      {loopEval.remainingText}
                    </p>
                  )}
                </div>
              )}

              {/* Highlighted Transcript */}
              <HighlightedTranscript
                state={liveState}
                inputMode={inputMode}
                onManualTextChange={handleManualTextChange}
                textareaRef={transcriptRef}
              />

              {/* ActionBar (Voice + Continue) – sticky dock on phones/tablets */}
              <div className="card voice-dock p-3.5 sm:p-5 space-y-3 sm:space-y-4">
                {/* Phones: compact row (orb + status + continue) */}
                <div className="sm:hidden">
                  <MicButton
                    state={micState}
                    onStart={handleStartMic}
                    onStop={handleStopMic}
                    disabled={!speechSupported}
                    layout="row"
                  >
                    <div className="flex items-center gap-2">
                      {hasTranscript && (
                        <button type="button" onClick={handleClear} className="btn-ghost !px-2 shrink-0">
                          {t.visit.clear}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={!hasTranscript}
                        onClick={handleContinueToStep2}
                        className="btn-primary flex-1 !min-h-[44px] !px-3 whitespace-nowrap"
                      >
                        {t.visit.continueBtn}
                      </button>
                    </div>
                  </MicButton>
                </div>

                <div className="hidden sm:flex justify-center">
                  <MicButton
                    state={micState}
                    onStart={handleStartMic}
                    onStop={handleStopMic}
                    disabled={!speechSupported}
                  />
                </div>

                <div className="hidden sm:flex items-center gap-2">
                  {hasTranscript && (
                    <Button variant="ghost" size="lg" onClick={handleClear}>
                      {t.visit.clear}
                    </Button>
                  )}
                  <Button
                    size="lg"
                    fullWidth
                    disabled={!hasTranscript}
                    onClick={handleContinueToStep2}
                  >
                    {t.visit.continueBtn}
                  </Button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 min-w-0">
              {/* Live Record Cards */}
              <LiveRecord
                state={liveState}
                onLockField={(field: LiveField, val) =>
                  setLiveState((prev) => lockField(prev, field, val))
                }
                onResolveAmbiguity={(field, val) =>
                  setLiveState((prev) => resolveAmbiguity(prev, field, val))
                }
              />
            </div>

            <BottomSheet
              open={demoSheetOpen}
              onClose={() => setDemoSheetOpen(false)}
              title={t.visit.demoSheetTitle}
            >
              <div className="space-y-3">
                <p className="text-caption font-semibold text-[var(--amber-dk)] bg-[var(--amber-soft)] rounded-input px-3 py-2">
                  Simulated demo narration – not live voice
                </p>
                {ASR_TIMELINES.map((tl) => (
                  <button
                    key={tl.id}
                    type="button"
                    onClick={() => handleReplayTimeline(tl)}
                    className="w-full text-left rounded-card border border-line bg-surface p-4 min-h-[56px] hover:border-primary hover:bg-primary-tint/30 press-feedback space-y-1"
                  >
                    <p className="text-body font-bold text-primary-ink">
                      {tl.label}
                    </p>
                    <p className="text-caption text-ink-soft">{tl.description}</p>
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
                      stroke="var(--border)"
                      strokeWidth="4"
                    />
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="var(--accent)"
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
                  <span className="rounded-full bg-[var(--amber-soft)] text-[var(--amber-dk)] px-3 py-1 text-caption font-semibold shrink-0">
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
          <div className="max-w-[480px] mx-auto space-y-4">
            {loopEval.items.some((i) => i.source === "followup" && i.tentativeClosed) && (
              <div className="card p-4 space-y-2.5">
                <p className="text-[14px] font-bold text-ink">
                  {t.visitExtra.bandKareinHeading}
                </p>
                <div className="space-y-2">
                  {loopEval.items
                    .filter((i) => i.source === "followup" && i.tentativeClosed)
                    .map((item) => {
                      const checked = confirmedCloseIds.includes(item.id);
                      return (
                        <label
                          key={item.id}
                          className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 cursor-pointer"
                          style={{ borderColor: "var(--border)", background: "var(--bg-base)" }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                setConfirmedCloseIds((prev) =>
                                  e.target.checked
                                    ? [...prev, item.id]
                                    : prev.filter((x) => x !== item.id)
                                );
                              }}
                              className="w-5 h-5 accent-[var(--accent)]"
                            />
                            <span className="text-[14px] font-medium truncate text-ink">
                              {item.title}
                            </span>
                          </div>
                          <span className="badge badge-teal shrink-0">
                            {t.visitExtra.bandKareinBadge}
                          </span>
                        </label>
                      );
                    })}
                </div>
              </div>
            )}

            {saveError && (
              <div
                role="alert"
                className="rounded-card bg-[var(--red-soft)] border border-[var(--red-dk)]/30 p-4 flex items-start gap-2.5 text-[var(--red-dk)]"
              >
                <Icon name="warning" size={20} className="shrink-0 mt-0.5" />
                <p className="text-secondary font-semibold">{saveError}</p>
              </div>
            )}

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
                const profile =
                  household ??
                  findOrCreateHousehold(womanName, {
                    isDemo: finalDraft.input_mode === "simulated",
                  });
                let saved: ReturnType<typeof saveRecord>;
                try {
                  saved = saveRecord({
                    ...finalDraft,
                    household_id: profile.id,
                  });
                } catch {
                  // Storage full / unavailable: keep the draft in session so nothing is lost.
                  setSaveError(t.ops.saveFailed);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                  return;
                }
                setSaveError(null);

                for (const closeId of confirmedCloseIds) {
                  updateFollowUpStatus(closeId, "completed", undefined, saved.id);
                }

                if (
                  finalDraft.values.next_visit &&
                  finalDraft.meta.next_visit.status === "confirmed"
                ) {
                  createFollowUp({
                    household_id: profile.id,
                    visit_id: saved.id,
                    title: "Next scheduled visit",
                    fieldRef: "next_visit",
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
                router.push(recordHref(saved.id));
              }}
              onBackToChat={() => setStep(2)}
            />
          </div>
        )}
      </main>

      <PrivacySheet
        open={privacySheetOpen}
        onClose={() => setPrivacySheetOpen(false)}
      />
    </AppShell>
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
