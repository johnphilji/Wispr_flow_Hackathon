"use client";

import React, { useEffect, useState } from "react";
import { Check, Globe, Mic, Play, Square, Volume2, AlertTriangle } from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { VoiceHabits } from "@/components/VoiceHabits";
import {
  LANG_OPTIONS,
  getVoiceInputLang,
  getVoiceResponseLang,
  setVoiceInputLang,
  setVoiceResponseLang,
  type AppLang,
} from "@/lib/lang";
import { getLocaleStrings, useAppLang } from "@/lib/i18n";
import { canSpeak, speak, stopSpeaking } from "@/lib/speak";
import {
  HINGLISH_FLOW_TEST_PHRASES,
  VOICE_TEST_SAMPLES,
  diagnoseTtsSupport,
  getTtsRate,
  getTtsVoiceUri,
  setTtsRate,
  setTtsVoiceUri,
  waitForVoicesReady,
  type TtsWarningCode,
} from "@/lib/voice/tts";
import {
  checkOwnVoice,
  getOwnVoice,
  installOwnVoice,
  ownVoiceSupported,
  subscribeOwnVoice,
} from "@/lib/voice/ownVoice";
import { VOICE_OF } from "@/lib/voice/spoken/spokenText";

/** The four networks, engine and worker of one language; shown before downloading. */
const OWN_VOICE_MB = 38;

export default function VoiceTestPage() {
  const [appLang, setAppLang] = useAppLang();
  const [inputLang, setInputLangState] = useState<AppLang>(appLang);
  const [outputLang, setOutputLangState] = useState<AppLang>(appLang);
  const [rate, setRateState] = useState<number>(1);
  const [selectedUri, setSelectedUri] = useState<string>("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [warning, setWarning] = useState<TtsWarningCode>(null);
  const [customText, setCustomText] = useState<string>(VOICE_TEST_SAMPLES.hinglish);
  const [speaking, setSpeaking] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const [own, setOwn] = useState(getOwnVoice);
  const [ownPossible, setOwnPossible] = useState(false);

  const L = getLocaleStrings(appLang).voiceSettings;
  const voiceId = VOICE_OF[outputLang];
  const ownReady = own.installed.includes(voiceId);

  useEffect(() => {
    setOwnPossible(ownVoiceSupported());
    void checkOwnVoice().then(() => setOwn(getOwnVoice()));
    return subscribeOwnVoice(() => setOwn(getOwnVoice()));
  }, []);

  useEffect(() => {
    setInputLangState(getVoiceInputLang());
    setOutputLangState(getVoiceResponseLang());
    setRateState(getTtsRate());
  }, []);

  useEffect(() => {
    let active = true;
    function refreshVoices() {
      if (!active) return;
      const diag = diagnoseTtsSupport(outputLang);
      setVoices(diag.availableVoices);
      setWarning(diag.warning);
      const saved = getTtsVoiceUri(outputLang);
      setSelectedUri(saved ?? "");
    }
    refreshVoices();
    void waitForVoicesReady().then(() => refreshVoices());
    if (canSpeak() && typeof window.speechSynthesis.addEventListener === "function") {
      window.speechSynthesis.addEventListener("voiceschanged", refreshVoices);
      return () => {
        active = false;
        window.speechSynthesis.removeEventListener("voiceschanged", refreshVoices);
      };
    }
    return () => {
      active = false;
    };
  }, [outputLang]);

  function flashSaved() {
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  }

  function handlePlay(text: string, lang: AppLang) {
    setSpeaking(true);
    speak(
      text,
      lang,
      () => setSpeaking(false),
      {
        rate,
        voiceUri: lang === outputLang && selectedUri ? selectedUri : undefined,
        onWarning: (w) => setWarning(w),
      }
    );
  }

  return (
    <AppShell>
      <TopBar title={L.title} backHref="/more" />

      <div className="page-container py-5 space-y-5">
        <div className="surface-card p-5 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="font-display text-[22px] sm:text-[26px] font-bold text-ink leading-tight">
                {L.title}
              </h1>
              <p className="text-[14px] text-ink-soft mt-1">{L.subtitle}</p>
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--mint)] text-[var(--brand)] shrink-0">
              <Volume2 size={20} />
            </span>
          </div>

          {savedToast && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--green-soft)] text-[var(--green-dk)] px-3 py-1 text-[12.5px] font-semibold">
              <Check size={14} /> {L.savedNote}
            </div>
          )}
        </div>

        {/* 1. Separate language preferences */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="surface-card p-4 space-y-3">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-ink">
              <Globe size={16} className="text-[var(--brand)]" />
              <span>{L.appLangLabel}</span>
            </div>
            <div className="flex flex-col gap-2">
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => {
                    setAppLang(opt.code);
                    flashSaved();
                  }}
                  aria-pressed={appLang === opt.code}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left transition-colors min-h-[44px] ${
                    appLang === opt.code
                      ? "bg-[var(--brand)] text-[var(--brand-text)] border-[var(--brand)]"
                      : "bg-surface border-line text-ink hover:bg-[var(--row-hover)]"
                  }`}
                >
                  <span className="font-semibold text-[14px]">{opt.label}</span>
                  <span className="text-[11px] uppercase tracking-wider opacity-80">{opt.short}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="surface-card p-4 space-y-3">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-ink">
              <Mic size={16} className="text-[var(--brand)]" />
              <span>{L.voiceInputLabel}</span>
            </div>
            <div className="flex flex-col gap-2">
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => {
                    setInputLangState(opt.code);
                    setVoiceInputLang(opt.code);
                    flashSaved();
                  }}
                  aria-pressed={inputLang === opt.code}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left transition-colors min-h-[44px] ${
                    inputLang === opt.code
                      ? "bg-[var(--mint)] text-[var(--brand)] border-[var(--brand)] font-semibold"
                      : "bg-surface border-line text-ink hover:bg-[var(--row-hover)]"
                  }`}
                >
                  <span className="text-[14px]">{opt.label}</span>
                  <span className="text-[11px] opacity-75">{opt.bcp47}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="surface-card p-4 space-y-3">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-ink">
              <Volume2 size={16} className="text-[var(--brand)]" />
              <span>{L.voiceOutputLabel}</span>
            </div>
            <div className="flex flex-col gap-2">
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => {
                    setOutputLangState(opt.code);
                    setVoiceResponseLang(opt.code);
                    setCustomText(VOICE_TEST_SAMPLES[opt.code]);
                    flashSaved();
                  }}
                  aria-pressed={outputLang === opt.code}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left transition-colors min-h-[44px] ${
                    outputLang === opt.code
                      ? "bg-[var(--lavender)] text-[var(--lavender-dk)] border-[var(--lavender-dk)] font-semibold"
                      : "bg-surface border-line text-ink hover:bg-[var(--row-hover)]"
                  }`}
                >
                  <span className="text-[14px]">{opt.label}</span>
                  <span className="text-[11px] opacity-75">{opt.bcp47}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 2. Voice selection & speaking speed */}
        <section className="surface-card p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="indian-voice-select" className="block text-[13.5px] font-semibold text-ink">
                {L.preferredVoiceLabel}
              </label>
              <select
                id="indian-voice-select"
                value={selectedUri}
                onChange={(e) => {
                  const uri = e.target.value;
                  setSelectedUri(uri);
                  setTtsVoiceUri(outputLang, uri || null);
                  flashSaved();
                }}
                className="w-full min-h-[44px] rounded-xl border border-line bg-surface px-3 text-[15px] text-ink"
              >
                <option value="">{L.ownVoice}</option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="speech-rate-range" className="flex items-center justify-between text-[13.5px] font-semibold text-ink">
                <span>{L.speechRateLabel}</span>
                <span className="tabular-nums text-ink-soft">{rate.toFixed(2)}x</span>
              </label>
              <input
                id="speech-rate-range"
                type="range"
                min={0.7}
                max={1.3}
                step={0.05}
                value={rate}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setRateState(next);
                  setTtsRate(next);
                }}
                className="w-full accent-[var(--brand)] min-h-[44px]"
              />
            </div>
          </div>

          <div className="space-y-2 text-[14px]" role="status">
            {ownReady ? (
              <p className="flex items-center gap-2 text-ink">
                <Check size={16} className="text-[var(--brand)] shrink-0" /> {L.ownReady}
              </p>
            ) : own.busy ? (
              <>
                <p className="text-ink">
                  {L.ownDownloading
                    .replace("{done}", String(Math.round(own.busy.done / 1e6)))
                    .replace("{total}", String(Math.round(own.busy.total / 1e6)))}
                </p>
                <progress className="w-full" max={own.busy.total} value={own.busy.done} aria-label={L.ownVoice} />
              </>
            ) : ownPossible ? (
              <button
                type="button"
                onClick={() => void installOwnVoice(voiceId)}
                className="btn-secondary inline-flex items-center px-4 min-h-[48px] rounded-full font-semibold text-[15px]"
              >
                {L.ownDownload.replace("{mb}", String(own.installed.length > 0 ? 10 : OWN_VOICE_MB))}
              </button>
            ) : null}
            {own.failed && !own.busy && !ownReady && <p className="text-[var(--amber-dk)]">{L.ownFailed}</p>}
          </div>

          {!ownReady && (warning === "no_native_voice" || warning === "no_indian_english_voice") ? (
            <div className="flex items-start gap-2.5 rounded-xl bg-[var(--amber-soft)] text-[var(--amber-dk)] p-3.5 text-[13.5px]">
              <AlertTriangle size={18} className="shrink-0 mt-0.5" />
              <span>{L.noNativeVoice}</span>
            </div>
          ) : !ownReady && warning === "fallback_hindi" ? (
            <div className="flex items-start gap-2.5 rounded-xl bg-[var(--lavender)] text-[var(--lavender-dk)] p-3.5 text-[13.5px]">
              <AlertTriangle size={18} className="shrink-0 mt-0.5" />
              <span>{L.usingFallbackHindi}</span>
            </div>
          ) : null}
        </section>

        <VoiceHabits />

        <section className="surface-card p-5 space-y-3">
          <h2 className="font-display text-[17px] font-bold text-ink">{L.hearIt}</h2>
          <div className="space-y-2">
            {HINGLISH_FLOW_TEST_PHRASES.map((phrase) => (
              <div
                key={phrase}
                className="rounded-xl border border-line bg-bg px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <p className="min-w-0 text-[14.5px] font-medium text-ink break-words">{phrase}</p>
                <button
                  type="button"
                  onClick={() => handlePlay(phrase, "hinglish")}
                  className="shrink-0 inline-flex items-center justify-center h-11 w-11 rounded-full bg-[var(--accent)] text-[var(--accent-ink)]"
                  aria-label={`${L.playSample}: ${phrase}`}
                >
                  <Play size={16} />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Test all 5 Indian-language sample phrases */}
        <section className="surface-card p-5 space-y-4">
          <h2 className="font-display text-[18px] font-bold text-ink">{L.testTitle}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {LANG_OPTIONS.map((opt) => (
              <div
                key={opt.code}
                className="rounded-2xl border border-line bg-bg p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-[12px] font-bold uppercase tracking-wider text-ink-soft">
                    {opt.label} · {opt.bcp47}
                  </div>
                  <p className="text-[15px] text-ink font-medium mt-1 break-words">
                    {VOICE_TEST_SAMPLES[opt.code]}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handlePlay(VOICE_TEST_SAMPLES[opt.code], opt.code)}
                  className="shrink-0 inline-flex items-center justify-center h-11 w-11 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 transition-opacity"
                  aria-label={`${L.playSample}: ${opt.label}`}
                >
                  <Play size={18} />
                </button>
              </div>
            ))}
          </div>

          <div className="pt-2 space-y-2">
            <label htmlFor="custom-tts-input" className="block text-[13.5px] font-semibold text-ink">
              {L.customTextLabel}
            </label>
            <textarea
              id="custom-tts-input"
              rows={2}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              className="w-full rounded-xl border border-line bg-surface p-3 text-[16px] text-ink"
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => handlePlay(customText, outputLang)}
                className="btn-primary inline-flex items-center gap-2 px-5 min-h-[48px] rounded-full font-semibold text-[15px]"
              >
                <Play size={16} /> {L.playSample}
              </button>
              {speaking && (
                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    setSpeaking(false);
                  }}
                  className="btn-secondary inline-flex items-center gap-2 px-4 min-h-[48px] rounded-full font-semibold text-[15px]"
                >
                  <Square size={15} /> {L.stopAudio}
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
