/**
 * ChatThread – warm notebook follow-up dialogue UI, localized.
 * Each question can be answered by voice, by typing or with a chip, and optionally read aloud.
 */

"use client";

import React, { useState, useRef, useEffect } from "react";
import { Volume2, VolumeX } from "lucide-react";
import type { ChatMessage } from "@/lib/dialogue";
import type { AppLang } from "@/lib/lang";
import { getTranslations } from "@/lib/i18n";
import { canSpeak, getReadAloud, setReadAloud, speak, stopSpeaking } from "@/lib/speak";
import { openGuide, useGuideActions } from "@/lib/guide/bus";
import { Button, Card, Chip } from "@/components/ui";
import { VoiceAnswerBar } from "./VoiceAnswerBar";

interface ChatThreadProps {
  messages: ChatMessage[];
  lang: AppLang;
  done: boolean;
  onSendAnswer: (utterance: string, shown?: string) => void;
  onProceedToConfirm: () => void;
  /** Arrived by voice: read questions aloud without changing the saved preference. */
  handsFree?: boolean;
}

export function ChatThread({
  messages,
  lang,
  done,
  onSendAnswer,
  onProceedToConfirm,
  handsFree = false,
}: ChatThreadProps) {
  const t = getTranslations(lang);
  const c = t.finale.chat;
  const [speechOut, setSpeechOut] = useState(false);
  const [readAloud, setReadAloudState] = useState(false);
  const [listenSignal, setListenSignal] = useState(0);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const lastMessage = messages[messages.length - 1];
  const question = lastMessage?.sender === "assistant" ? lastMessage : undefined;
  const activeChips = done ? undefined : question?.chips;

  useEffect(() => {
    setSpeechOut(canSpeak());
    setReadAloudState(canSpeak() && (handsFree || getReadAloud()));
    return stopSpeaking;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
  }, [messages.length, done]);

  // Read the newest question, then open the mic for the answer.
  useEffect(() => {
    if (!readAloud || !question) return;
    let cancelled = false;
    speak(question.text, lang, (finished) => {
      if (!finished || cancelled) return;
      if (!done) setListenSignal((n) => n + 1);
      else if (handsFree) {
        // Started by voice: show the review and ask there. Saving still needs a spoken "Haan".
        onProceedToConfirm();
        setTimeout(() => openGuide("save karo"), 300);
      }
    });
    return () => {
      cancelled = true;
      stopSpeaking();
    };
    // Only a new question should speak again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readAloud, question?.id, lang]);

  useGuideActions({
    next: done ? onProceedToConfirm : undefined,
    repeat: question
      ? () => speak(question.text, lang, (finished) => finished && !done && setListenSignal((n) => n + 1))
      : undefined,
  });

  function toggleReadAloud() {
    const next = !readAloud;
    setReadAloudState(next);
    setReadAloud(next);
    if (!next) stopSpeaking();
  }

  return (
    <Card raised className="p-0 overflow-hidden flex flex-col min-w-0">
      {speechOut && (
        <div className="px-4 pt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          <button
            type="button"
            onClick={toggleReadAloud}
            aria-pressed={readAloud}
            className="btn-secondary gap-1.5 !min-h-[44px] !px-3.5 text-[13px]"
          >
            {readAloud ? (
              <Volume2 size={16} aria-hidden="true" />
            ) : (
              <VolumeX size={16} aria-hidden="true" />
            )}
            <span>{c.readAloud}</span>
          </button>
          {readAloud && <span className="text-[12px] text-ink-soft">{c.readAloudHint}</span>}
        </div>
      )}

      <div className="p-4 space-y-4 max-h-[380px] overflow-y-auto" aria-live="polite">
        {messages.map((m) => {
          const isUser = m.sender === "user";
          return (
            <div
              key={m.id}
              className={`flex items-end gap-2 ${isUser ? "justify-end" : "justify-start"}`}
            >
              {!isUser && (
                <div
                  aria-hidden="true"
                  className="w-8 h-8 rounded-full bg-primary-tint text-primary-ink font-bold text-caption flex items-center justify-center shrink-0"
                >
                  A
                </div>
              )}
              <div
                className={[
                  "max-w-[82%] rounded-card px-4 py-3 text-body leading-snug break-words",
                  isUser
                    ? "bg-primary-tint text-ink rounded-br-[6px]"
                    : "bg-bg-deep text-ink rounded-bl-[6px]",
                ].join(" ")}
              >
                {m.text}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {activeChips && activeChips.length > 0 && (
        <div className="px-4 pb-3 flex flex-wrap gap-2" role="group" aria-label={c.quickReply}>
          {activeChips.map((chip) => (
            <Chip
              key={chip.label}
              onClick={() => {
                stopSpeaking();
                onSendAnswer(chip.value, chip.label);
              }}
            >
              {chip.label}
            </Chip>
          ))}
        </div>
      )}

      {done ? (
        <div className="border-t border-line p-4 bg-primary-tint/40">
          <Button size="lg" fullWidth onClick={onProceedToConfirm}>
            {t.visit.proceedToConfirm}
          </Button>
        </div>
      ) : (
        <div
          className="border-t border-line p-3 bg-surface"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <VoiceAnswerBar
            lang={lang}
            answerKey={question?.id}
            placeholder={t.visit.chatPlaceholder}
            inputLabel={c.answerInput}
            autoStartSignal={listenSignal}
            onInteract={stopSpeaking}
            onAnswer={(text) => {
              stopSpeaking();
              onSendAnswer(text);
            }}
          />
        </div>
      )}
    </Card>
  );
}
