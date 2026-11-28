/**
 * ChatThread – interactive follow-up dialogue UI.
 * Displays assistant & user bubbles, quick-reply chips matching the current question,
 * a mic button (reusing speech.ts) and a text input for answers.
 */

"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import type { ChatMessage, QuickReplyChip } from "@/lib/dialogue";
import type { AppLang } from "@/lib/lang";
import {
  createRecognizer,
  isSpeechSupported,
  type RecognizerController,
} from "@/lib/speech";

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
    <div className="rounded-2xl border border-brand-border bg-white overflow-hidden flex flex-col">
      {/* Chat bubbles */}
      <div
        className="p-4 space-y-3 max-h-[380px] overflow-y-auto"
        aria-live="polite"
      >
        {messages.map((m) => (
          <div
            key={m.id}
            className={[
              "flex",
              m.sender === "user" ? "justify-end" : "justify-start",
            ].join(" ")}
          >
            <div
              className={[
                "max-w-[85%] rounded-2xl px-4 py-3 text-[18px] leading-snug break-words",
                m.sender === "user"
                  ? "bg-brand-teal text-white rounded-br-sm"
                  : "bg-brand-bg border border-brand-border text-brand-text rounded-bl-sm",
              ].join(" ")}
            >
              {m.text}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Quick-reply chips */}
      {activeChips && activeChips.length > 0 && (
        <div className="px-4 pb-3 flex flex-wrap gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              aria-label={`Quick reply: ${chip.label}`}
              onClick={() => handleChipClick(chip)}
              className="rounded-full border border-teal-700 bg-teal-50 px-4 py-2.5 min-h-[56px] text-[16px] font-semibold text-teal-900 hover:bg-teal-100 active:scale-95 transition-colors focus-visible:outline focus-visible:outline-4 focus-visible:outline-teal-700"
            >
              {chip.label}
            </button>
          ))}
        </div>
      )}

      {/* Error message */}
      {micError && (
        <p role="alert" className="px-4 pb-2 text-[16px] text-brand-error font-medium">
          {micError}
        </p>
      )}

      {/* Answer input or Proceed button */}
      {done ? (
        <div className="border-t border-brand-border p-4 bg-teal-50">
          <button
            type="button"
            onClick={onProceedToConfirm}
            className="w-full rounded-2xl bg-brand-teal text-white font-bold text-[18px] px-6 py-4 min-h-[56px] hover:bg-teal-800 transition-colors focus-visible:outline focus-visible:outline-4 focus-visible:outline-teal-700"
          >
            Aage badhein / Confirm Record →
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmitText}
          className="border-t border-brand-border p-3 bg-gray-50 flex items-center gap-2"
        >
          {speechAvailable && (
            <button
              type="button"
              onClick={handleToggleMic}
              aria-label={isListening ? "Stop mic" : "Speak answer"}
              aria-pressed={isListening}
              className={[
                "rounded-xl min-w-[56px] min-h-[56px] flex items-center justify-center shrink-0 transition-colors",
                isListening
                  ? "bg-brand-error text-white"
                  : "bg-teal-50 border border-teal-300 text-teal-800 hover:bg-teal-100",
              ].join(" ")}
            >
              {isListening ? "■" : "🎤"}
            </button>
          )}

          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Jawab likhein ya bolein…"
            aria-label="Answer input"
            className="flex-1 min-w-0 rounded-xl border border-brand-border bg-white px-4 py-3 min-h-[56px] text-[18px] text-brand-text placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-700"
          />

          <button
            type="submit"
            disabled={!inputValue.trim()}
            aria-label="Send answer"
            className="rounded-xl bg-brand-teal text-white font-bold px-5 min-w-[56px] min-h-[56px] text-[18px] hover:bg-teal-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            Send
          </button>
        </form>
      )}
    </div>
  );
}

