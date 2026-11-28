/**
 * /visit – Household visit recording page.
 * Step 1: Capture narration (microphone, typing, or simulated demo narration).
 * Step 2: Rule-based extraction + one-question-at-a-time ChatThread + live FieldCards.
 * Step 3: Confirm & Save placeholder.
 */

"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { MicButton, type MicState } from "@/components/MicButton";
import { TranscriptBox } from "@/components/TranscriptBox";
import { InputModeTag } from "@/components/InputModeTag";
import { FieldCard } from "@/components/FieldCard";
import { ChatThread } from "@/components/ChatThread";
import { ConfirmScreen } from "@/components/ConfirmScreen";
import { DEMO_NARRATIONS } from "@/data/demo-narrations";
import { getLang, getLangOption, type AppLang } from "@/lib/lang";
import {
  createRecognizer,
  isSpeechSupported,
  nextInputModeOnEdit,
  UNSUPPORTED_BROWSER_MESSAGE,
  type RecognizerController,
} from "@/lib/speech";
import { extractDraft, FIELD_ORDER } from "@/lib/extract";
import {
  start as startDialogue,
  handleAnswer as handleDialogueAnswer,
  type ChatMessage,
  type DialogueState,
} from "@/lib/dialogue";
import { saveRecord } from "@/lib/storage";
import type { InputMode, VisitDraft } from "@/lib/types";

const DRAFT_STORAGE_KEY = "asha.draft";

export default function VisitPage() {
  const router = useRouter();
  const [lang, setLangState] = useState<AppLang>("hi");
  const [speechSupported, setSpeechSupported] = useState<boolean>(true);
  const [micState, setMicState] = useState<MicState>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [transcript, setTranscript] = useState<string>("");
  const [interimText, setInterimText] = useState<string>("");
  const [inputMode, setInputMode] = useState<InputMode | null>(null);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [dialogueState, setDialogueState] = useState<DialogueState | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  const recognizerRef = useRef<RecognizerController | null>(null);

  useEffect(() => {
    setLangState(getLang());
    setSpeechSupported(isSpeechSupported());

    return () => {
      recognizerRef.current?.abort();
      recognizerRef.current = null;
    };
  }, []);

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
      onInterim: (text) => {
        setInterimText(text);
      },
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
    const visitDraft: VisitDraft = {
      transcript: trimmed,
      input_mode: finalMode,
      lang,
      values,
      meta,
    };

    try {
      sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(visitDraft));
    } catch {
      // sessionStorage unavailable – proceed in-memory
    }

    const started = startDialogue(visitDraft);
    setDialogueState(started.state);
    setChatMessages(started.messages);
    setStep(2);
  }

  function handleChatAnswer(utterance: string) {
    if (!dialogueState) return;
    const res = handleDialogueAnswer(dialogueState, utterance);
    setDialogueState(res.state);
    setChatMessages((prev) => [...prev, ...res.messages]);

    try {
      sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(res.state.draft));
    } catch {
      // Ignore storage errors
    }
  }

  const langOption = getLangOption(lang);
  const canContinue = transcript.trim().length > 0;
  const activeDraft = dialogueState?.draft;

  return (
    <>
      <AppHeader title="Naya Daura / New Visit" showBack showHome />

      <main className="max-w-4xl mx-auto px-4 pt-6 pb-16 space-y-6">
        {/* Language context bar */}
        <div className="rounded-xl bg-teal-50 border border-teal-200 px-4 py-3 text-[16px] text-teal-900 flex flex-wrap items-center justify-between gap-2">
          <span>
            <span className="font-semibold">Bhaasha:</span> {langOption.label}
          </span>
          <Link
            href="/"
            className="underline font-medium text-teal-800 hover:text-teal-950 min-h-[44px] inline-flex items-center"
          >
            Badlein / Change
          </Link>
        </div>

        {step === 1 && (
          <div className="max-w-lg mx-auto space-y-6">
            {!speechSupported && (
              <div
                role="alert"
                className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-[16px] text-amber-900"
              >
                {UNSUPPORTED_BROWSER_MESSAGE}
              </div>
            )}

            <div className="rounded-2xl bg-white border border-brand-border px-5 py-6 space-y-4">
              <MicButton
                state={micState}
                onStart={handleStartMic}
                onStop={handleStopMic}
                disabled={!speechSupported}
              />

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-[16px] font-medium text-brand-error text-center"
                >
                  {errorMsg}
                </div>
              )}
            </div>

            <TranscriptBox
              value={transcript}
              interimText={interimText}
              onChange={handleTranscriptChange}
              onClear={handleClear}
              isListening={micState === "listening"}
              isSimulated={inputMode === "simulated"}
            />

            {inputMode && (
              <div className="flex items-center gap-2">
                <span className="text-[15px] text-gray-600">Input mode:</span>
                <InputModeTag mode={inputMode} size="sm" />
              </div>
            )}

            <details className="rounded-2xl border border-amber-300 bg-amber-50/60 px-4 py-3">
              <summary className="cursor-pointer font-semibold text-[16px] text-amber-900 min-h-[44px] flex items-center">
                Demo narrations (simulated) – not live voice
              </summary>
              <div className="mt-3 space-y-2.5">
                {DEMO_NARRATIONS.map((demo) => (
                  <button
                    key={demo.id}
                    type="button"
                    onClick={() => handleSelectDemo(demo.text)}
                    className="w-full text-left rounded-xl border border-amber-200 bg-white px-4 py-3 min-h-[56px] hover:border-teal-700 hover:bg-teal-50 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700"
                  >
                    <p className="font-bold text-[16px] text-teal-900">
                      {demo.label}
                    </p>
                    <p className="text-[14px] text-gray-500">{demo.subtitle}</p>
                    <p className="text-[15px] text-brand-text mt-1">
                      {demo.text}
                    </p>
                  </button>
                ))}
              </div>
            </details>

            <button
              type="button"
              disabled={!canContinue}
              onClick={handleContinueToStep2}
              className={[
                "w-full rounded-2xl px-6 py-4 min-h-[64px] font-bold text-[20px] text-white transition-colors",
                "flex flex-col items-center justify-center leading-snug",
                "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-teal-700",
                canContinue
                  ? "bg-brand-teal hover:bg-teal-800 active:scale-[0.99]"
                  : "bg-gray-300 text-gray-500 cursor-not-allowed",
              ].join(" ")}
            >
              <span>Aage badhein</span>
              <span className="text-[15px] font-normal opacity-90">Continue</span>
            </button>
          </div>
        )}

        {step === 2 && activeDraft && dialogueState && (
          <section aria-label="Follow-up dialogue and live fields" className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[20px] font-bold text-brand-text">
                  Step 2: Jaankari poori karein
                </h2>
                <p className="text-[14px] text-gray-500">
                  Answer follow-up questions; fields update live
                </p>
              </div>
              <InputModeTag mode={activeDraft.input_mode} />
            </div>

            {activeDraft.input_mode === "simulated" && (
              <div className="rounded-lg bg-amber-100 border border-amber-400 px-3 py-2 text-[14px] font-semibold text-amber-900">
                ⚠️ Simulated demo narration – not live voice
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              {/* Left: Follow-up Chat */}
              <div className="space-y-3">
                <h3 className="text-[16px] font-bold text-gray-700">
                  Sawaal-Jawaab / Follow-up Chat
                </h3>
                <ChatThread
                  messages={chatMessages}
                  lang={lang}
                  done={dialogueState.done}
                  onSendAnswer={handleChatAnswer}
                  onProceedToConfirm={() => setStep(3)}
                />
              </div>

              {/* Right: Live FieldCards */}
              <div className="space-y-3">
                <h3 className="text-[16px] font-bold text-gray-700">
                  Abhi Tak Mili Jaankari / Extracted Fields
                </h3>
                <div className="space-y-3">
                  {FIELD_ORDER.map((key) => (
                    <FieldCard
                      key={key}
                      fieldKey={key}
                      value={activeDraft.values[key]}
                      meta={activeDraft.meta[key]}
                    />
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStep(1)}
              className="w-full rounded-xl border border-gray-300 bg-white px-6 py-4 min-h-[56px] text-[18px] font-semibold text-gray-700 hover:border-teal-700 hover:bg-teal-50 transition-colors"
            >
              ← Wapas / Edit narration
            </button>
          </section>
        )}

        {step === 3 && activeDraft && (
          <div className="max-w-lg mx-auto">
            <ConfirmScreen
              draft={activeDraft}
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
                const saved = saveRecord(finalDraft);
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
