/**
 * VoiceStatusPanel – what the microphone is doing, in which language, and what to do when it
 * fails. "full" adds a check list that keeps browser connectivity separate from the speech
 * service, because being online does not prove the service can be reached.
 */

"use client";

import React from "react";
import Link from "next/link";
import { RotateCcw, Keyboard } from "lucide-react";
import { getLangOption, type AppLang } from "@/lib/lang";
import { getTranslations } from "@/lib/i18n";
import { useOnlineStatus } from "@/lib/pwa";
import { SPEECH_LANG_MAP, noVoiceReason } from "@/lib/speech";
import { useMicLevel } from "@/lib/useMicLevel";
import { OnlineVoiceButton } from "./OnlineVoiceButton";
import type { UseVoiceSession } from "@/lib/useVoiceSession";

interface VoiceStatusPanelProps {
  voice: UseVoiceSession;
  lang: AppLang;
  variant?: "full" | "line";
  /** Whether text was already captured, so the error can say it is kept. */
  hasText?: boolean;
  onRetry: () => void;
  onTypeInstead?: () => void;
}

export function VoiceStatusPanel({
  voice,
  lang,
  variant = "line",
  hasText = false,
  onRetry,
  onTypeInstead,
}: VoiceStatusPanelProps) {
  const t = getTranslations(lang);
  const v = t.finale.voice;
  const online = useOnlineStatus();
  const level = useMicLevel(voice.status === "listening" && voice.permission === "granted");

  const error = voice.supported ? voice.error : noVoiceReason();
  // "no speech" while the mic is still open is a hint, not a failure.
  const failed = !!error && !voice.active;
  const statusText = voice.status === "error" ? v.errorStatus : v[voice.status];
  const live = voice.status === "listening";

  if (variant === "line" && voice.status === "idle" && !error) return null;

  const rows: Array<[string, string]> = [
    [
      v.micLabel,
      voice.permission === "granted"
        ? v.permGranted
        : voice.permission === "denied"
        ? v.permDenied
        : voice.permission === "prompt"
        ? v.permPrompt
        : v.permUnknown,
    ],
    [v.netLabel, online ? v.netOn : v.netOff],
    [
      v.svcLabel,
      !voice.supported
        ? v.svcNone
        : error === "network" || error === "service_unavailable" || error === "language_unsupported"
        ? v.svcFailed
        : voice.serviceOk
        ? v.svcOk
        : v.svcUntested,
    ],
  ];

  return (
    <div className="voice-panel" data-voice-status={voice.status}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p role="status" className="inline-flex items-center gap-2 text-[14px] font-semibold text-ink">
          <span className={`voice-dot ${live ? "is-live" : failed ? "is-error" : ""}`} aria-hidden="true" />
          {statusText}
        </p>
        <p className="text-[13px] text-ink-soft">
          {v.langLabel}:{" "}
          <strong className="text-ink">{getLangOption(lang).label}</strong>{" "}
          <span lang="en">({SPEECH_LANG_MAP[lang]})</span>
        </p>
        <p className="text-[13px] text-ink-soft">{t.off.voice.mode[voice.voiceMode]}</p>
        {level !== null && (
          <span
            className="voice-level"
            role="img"
            aria-label={v.levelLabel}
            title={v.levelLabel}
          >
            <span style={{ transform: `scaleX(${Math.max(0.04, level)})` }} />
          </span>
        )}
      </div>

      {error && !failed && <p className="text-[13px] text-[var(--amber-dk)] font-medium">{v.err[error]}</p>}

      {failed && error && (
        <div role="alert" className="rounded-xl bg-[var(--red-soft)] text-[var(--red-dk)] p-3 space-y-2.5">
          <p className="text-[14px] font-semibold">
            {v.err[error]}
            {hasText && <> {v.kept}</>}
          </p>
          <div className="flex flex-wrap gap-2">
            {error === "offline_voice_missing" && <OnlineVoiceButton label={v.useOnline} onDone={onRetry} />}
            {voice.supported && (
              <button type="button" onClick={onRetry} className="btn-secondary gap-1.5 !min-h-[44px]">
                <RotateCcw size={16} aria-hidden="true" />
                <span>{v.retry}</span>
              </button>
            )}
            {onTypeInstead && (
              <button type="button" onClick={onTypeInstead} className="btn-secondary gap-1.5 !min-h-[44px]">
                <Keyboard size={16} aria-hidden="true" />
                <span>{v.typeInstead}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {variant === "full" && (
        <details className="voice-details">
          <summary>{v.title}</summary>
          <dl>
            {rows.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p>{v.svcNote}</p>
          <p>
            <Link href="/data" className="underline font-semibold text-ink">
              {t.off.voice.title}
            </Link>
          </p>
          <p>{v.langHint}</p>
        </details>
      )}
    </div>
  );
}
