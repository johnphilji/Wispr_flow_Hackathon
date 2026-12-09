/**
 * ChatThread – warm notebook follow-up dialogue UI, localized.
 */

"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import type { ChatMessage, QuickReplyChip } from "@/lib/dialogue";
import type { AppLang } from "@/lib/lang";
import { getTranslations } from "@/lib/i18n";
import {
  createRecognizer,
  isSpeechSupported,
  type RecognizerController,
} from "@/lib/speech";
import { Button, Card, Chip, Icon } from "@/components/ui";

interface ChatThreadProps {
  messages: ChatMessage[];
  lang: AppLang;
  done: boolean;
  onSendAnswer: (utterance: string) => void;
  onProceedToConfirm: () => void;
}

export function ChatThread({
  messages,
  lang,
  done,
  onSendAnswer,
  onProceedToConfirm,
}: ChatThreadProps) {
  const t = getTranslations(lang);
  const [inputValue, setInputValue] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [speechAvailable, setSpeechAvailable] = useState(false);

  const recognizerRef = useRef<RecognizerController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSpeechAvailable(isSpeechSupported());
    return () => {
      recognizerRef.current?.abort();
      recognizerRef.current = null;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages.length, done]);

  const handleSubmitText = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      const trimmed = inputValue.trim();
      if (!trimmed || done) return;
      recognizerRef.current?.abort();
      setIsListening(false);
      setMicError(null);
      onSendAnswer(trimmed);
      setInputValue("");
    },
    [inputValue, done, onSendAnswer]
  );

  function handleChipClick(chip: QuickReplyChip) {
    if (done) return;
    recognizerRef.current?.abort();
    setIsListening(false);
    setMicError(null);
    onSendAnswer(chip.value);
  }

  function handleToggleMic() {
    if (done) return;
    if (isListening) {
      recognizerRef.current?.stop();
      setIsListening(false);
      return;
    }

    setMicError(null);
    recognizerRef.current?.abort();

    const controller = createRecognizer({
      lang,
      onInterim: (interim) => {
        if (interim) setInputValue(interim);
      },
      onFinal: (finalChunk) => {
        if (finalChunk) {
          setInputValue("");
          recognizerRef.current?.stop();
          setIsListening(false);
          onSendAnswer(finalChunk);
        }
      },
      onError: (msg) => {
        setIsListening(false);
        setMicError(msg);
      },
      onEnd: () => {
        setIsListening(false);
      },
    });

    recognizerRef.current = controller;
    setIsListening(true);
    controller.start();
  }

  const lastMessage = messages[messages.length - 1];
  const activeChips =
    !done && lastMessage?.sender === "assistant" ? lastMessage.chips : undefined;

  return (
    <Card raised className="p-0 overflow-hidden flex flex-col">
      <div
        className="p-4 space-y-4 max-h-[380px] overflow-y-auto"
        aria-live="polite"
      >
        {messages.map((m) => {
          const isUser = m.sender === "user";
          return (
            <div
              key={m.id}
              className={[
                "flex items-end gap-2",
                isUser ? "justify-end" : "justify-start",
              ].join(" ")}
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
        <div className="px-4 pb-3 flex flex-wrap gap-2">
          {activeChips.map((chip) => (
            <Chip
              key={chip.label}
              aria-label={`Quick reply: ${chip.label}`}
              onClick={() => handleChipClick(chip)}
            >
              {chip.label}
            </Chip>
          ))}
        </div>
      )}

      {micError && (
        <p role="alert" className="px-4 pb-2 text-caption text-danger font-semibold">
          {micError}
        </p>
      )}

      {done ? (
        <div className="border-t border-line p-4 bg-primary-tint/40">
          <Button size="lg" fullWidth onClick={onProceedToConfirm}>
            {t.visit.proceedToConfirm}
          </Button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmitText}
          className="border-t border-line p-3 bg-surface flex items-center gap-2"
          style={{
            paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
          }}
        >
          {speechAvailable && (
            <button
              type="button"
              onClick={handleToggleMic}
              aria-label={isListening ? "Stop mic" : "Speak answer"}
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
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={t.visit.chatPlaceholder}
            aria-label="Answer input"
            className="flex-1 min-w-0 rounded-input border border-line bg-surface-raised px-4 py-3 min-h-[56px] text-body text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-primary"
          />

          <button
            type="submit"
            disabled={!inputValue.trim()}
            aria-label="Send answer"
            className="rounded-input bg-primary text-[var(--brand-text)] font-bold min-w-[56px] min-h-[56px] flex items-center justify-center hover:bg-primary-press disabled:bg-bg-deep disabled:text-ink-faint press-feedback shrink-0"
          >
            <Icon name="send" size={20} />
          </button>
        </form>
      )}
    </Card>
  );
}
