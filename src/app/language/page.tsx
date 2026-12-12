/** /language – Second opening screen. Each language is written in its own script and says hello when tapped. */

"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Volume2 } from "lucide-react";
import { stopIntro } from "@/lib/introVoice";
import { getLocaleStrings, useAppLang } from "@/lib/i18n";
import { getLang, LANG_OPTIONS, type AppLang } from "@/lib/lang";
import { speak, stopSpeaking } from "@/lib/speak";
import { LANGUAGE_CARD, welcomeCopy } from "@/lib/welcomeCopy";

export default function LanguagePage() {
  const router = useRouter();
  const [lang, setLang] = useAppLang();
  const [picked, setPicked] = useState<AppLang | null>(null);
  const shown = picked ?? lang;
  const c = welcomeCopy(shown);

  useEffect(() => {
    router.prefetch("/login");
    try {
      // Coming back to this screen: keep what was chosen. The first time, nothing is chosen for her.
      if (localStorage.getItem("asha.lang")) setPicked(getLang());
    } catch {
      // Nothing stored
    }
    return stopSpeaking;
  }, [router]);

  function choose(code: AppLang) {
    setPicked(code);
    setLang(code);
    stopIntro();
    speak(LANGUAGE_CARD[code].greeting, code);
  }

  return (
    <main className="opening">
      <header className="opening-bar">
        <button type="button" onClick={() => router.push("/")} aria-label={c.back} className="opening-icon">
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
      </header>

      <div className="opening-body">
        <div className="space-y-1.5">
          <h1 className="opening-title">{picked ? getLocaleStrings(picked).login.chooseLang : "अपनी भाषा चुनें"}</h1>
          <p className="text-[16px] text-ink-soft">{picked ? c.langHint : "Choose your language"}</p>
        </div>

        <fieldset className="lang-list">
          <legend className="sr-only">Choose your language</legend>
          {LANG_OPTIONS.map((o, i) => (
            <label key={o.code} className="lang-card" data-on={picked === o.code} style={{ animationDelay: `${i * 55}ms` }}>
              <input type="radio" name="language" value={o.code} checked={picked === o.code} onChange={() => choose(o.code)} className="sr-only" />
              <span className="lang-letter" aria-hidden="true">{LANGUAGE_CARD[o.code].letter}</span>
              <span className="min-w-0 flex-1">
                <span className="lang-name" lang={o.bcp47}>{o.label}</span>
                <span className="lang-hint">
                  {picked === o.code ? LANGUAGE_CARD[o.code].greeting : o.nativeHint}
                </span>
              </span>
              <span className="lang-check" aria-hidden="true">{picked === o.code ? <Check size={18} strokeWidth={3} /> : <Volume2 size={18} />}</span>
            </label>
          ))}
        </fieldset>
      </div>

      <div className="opening-foot">
        <button type="button" disabled={!picked} onClick={() => router.push("/login")} className="btn-accent w-full !min-h-[60px] !text-[18px]">
          {picked ? c.continue : "आगे बढ़ें · Continue"}
          <ArrowRight size={20} aria-hidden="true" />
        </button>
      </div>
    </main>
  );
}
