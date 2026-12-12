/**
 * VoiceAnswerBar – one spoken or typed answer: mic, text box, send. Used for clarification
 * answers, Step 3 corrections and due-list commands so all of them behave the same way.
 */

"use client";

import React, { useEffect, useRef, useState } from "react";
import type { AppLang } from "@/lib/lang";
import { getTranslations } from "@/lib/i18n";
import { handOverControl } from "@/lib/guide/bus";
import { useVoiceSession } from "@/lib/useVoiceSession";
import { Icon } from "@/components/ui";
import { VoiceStatusPanel } from "./VoiceStatusPanel";

interface VoiceAnswerBarProps {
  lang: AppLang;
  onAnswer: (text: string, source: "voice" | "typed") => void;
  /** Identifies what is being answered: one spoken answer is accepted per key. */
  answerKey?: string;
  placeholder: string;
  inputLabel: string;
  /** Changing this number opens the mic (after a question has been read aloud). */
  autoStartSignal?: number;
  /** Called when the worker takes over with the mic or keyboard. */
  onInteract?: () => void;
}

export function VoiceAnswerBar({
  lang,
  onAnswer,
  answerKey,
  placeholder,
  inputLabel,
  autoStartSignal = 0,
  onInteract,
}: VoiceAnswerBarProps) {
  const t = getTranslations(lang);
  const c = t.finale.chat;
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const heardForKey = useRef<string | null>(null);

  const voice = useVoiceSession({
    lang,
    mode: "single",
    onEvent: (ev) => {
      if (ev.kind === "interim") {
        setValue(ev.text);
        return;
      }
      setValue("");
      if (handOverControl(ev.text)) return;
      if (answerKey !== undefined) {
        if (heardForKey.current === answerKey) return;
        heardForKey.current = answerKey;
      }
      onAnswer(ev.text, "voice");
    },
  });
  const { abort, start } = voice;

  // A new question (or a chip tap) closes the mic from the previous one.
  useEffect(() => {
    abort();
    setValue("");
  }, [answerKey, abort]);

  useEffect(() => {
    if (autoStartSignal > 0) start();
  }, [autoStartSignal, start]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = value.trim();
    if (!text) return;
    abort();
    setValue("");
    onAnswer(text, "typed");
  }

  return (
    <div className="space-y-2.5 min-w-0">
      <VoiceStatusPanel
        voice={voice}
        lang={lang}
        onRetry={start}
        onTypeInstead={() => inputRef.current?.focus()}
      />
      <form onSubmit={submit} className="flex items-center gap-2">
        {voice.supported && (
          <button
            type="button"
            onClick={() => {
              onInteract?.();
              if (voice.active) voice.stop();
              else start();
            }}
            aria-label={voice.active ? c.stopMic : c.speakAnswer}
            aria-pressed={voice.active}
            className={[
              "rounded-full min-w-[56px] min-h-[56px] flex items-center justify-center shrink-0 press-feedback",
              voice.active ? "bg-rec text-white" : "orb-idle",
            ].join(" ")}
          >
            <Icon name={voice.active ? "stop" : "mic"} size={22} />
          </button>
        )}
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => {
            onInteract?.();
            if (voice.active) abort();
            setValue(e.target.value);
          }}
          placeholder={placeholder}
          aria-label={inputLabel}
          className="flex-1 min-w-0 rounded-input border border-line bg-surface-raised px-4 py-3 min-h-[56px] text-body text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <button
          type="submit"
          disabled={!value.trim()}
          aria-label={c.sendAnswer}
          className="rounded-input bg-primary text-[var(--brand-text)] font-bold min-w-[56px] min-h-[56px] flex items-center justify-center hover:bg-primary-press disabled:bg-bg-deep disabled:text-ink-faint press-feedback shrink-0"
        >
          <Icon name="send" size={20} />
        </button>
      </form>
    </div>
  );
}
