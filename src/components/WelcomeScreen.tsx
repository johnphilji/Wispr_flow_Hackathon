/**
 * WelcomeScreen – The first thing anyone sees: the logo comes alive, then "Get started".
 * For someone already using the app it plays shorter and opens their work by itself.
 */

"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, WifiOff } from "lucide-react";
import { playIntro } from "@/lib/introVoice";
import type { AppLang } from "@/lib/lang";
import { PROMISE } from "@/lib/welcomeCopy";

const WAVE = [10, 18, 30, 22, 40, 28, 14, 34, 46, 30, 20, 38, 26, 12, 24, 36, 18, 10];
const PROMISE_MS = 2600;

const reducedMotion = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The picture from the logo. The speech bubble is a second copy, so it can speak on its own. */
export function LogoMark({ className = "", alive = false }: { className?: string; alive?: boolean }) {
  return (
    <span className={`logo-mark ${className}`} data-alive={alive}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-mark.webp" alt="" width={740} height={602} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {alive && <img src="/logo-mark.webp" alt="" width={740} height={602} className="logo-bubble" />}
    </span>
  );
}

interface WelcomeScreenProps {
  /** null while it is not known yet whether someone already uses the app here. */
  returning: boolean | null;
  greeting: string;
  lang: AppLang;
  onStart: () => void;
}

export function WelcomeScreen({ returning, greeting, lang, onStart }: WelcomeScreenProps) {
  const [line, setLine] = useState(0);
  const startRef = useRef(onStart);
  startRef.current = onStart;

  useEffect(() => {
    if (!returning) return;
    // Let her finish speaking; with no sound, only the animation plays.
    let live = true;
    let timer = 0;
    const goIn = (ms: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => live && startRef.current(), ms);
    };
    goIn(5000);
    void playIntro(lang).then((said) => live && goIn(said ? 150 : reducedMotion() ? 500 : 1900));
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [returning, lang]);

  // Browsers may refuse sound before the first touch: then the first touch, or Get started, says it.
  useEffect(() => {
    if (returning !== false) return;
    const onTouch = () => {
      off();
      void playIntro(lang);
    };
    const off = () => {
      window.removeEventListener("click", onTouch, true);
      window.removeEventListener("keydown", onTouch, true);
    };
    let live = true;
    void playIntro(lang).then((said) => {
      if (said || !live) return;
      window.addEventListener("click", onTouch, true);
      window.addEventListener("keydown", onTouch, true);
    });
    return () => {
      live = false;
      off();
    };
  }, [returning, lang]);

  useEffect(() => {
    if (returning || reducedMotion()) return;
    const timer = window.setInterval(() => setLine((n) => (n + 1) % PROMISE.length), PROMISE_MS);
    return () => window.clearInterval(timer);
  }, [returning]);

  const promise = PROMISE[line];
  return (
    <main className="welcome">
      <div className="welcome-stage">
        <LogoMark alive className="w-[min(74vw,340px)] [@media(max-height:620px)]:w-[200px]" />

        <div className="voice-wave" aria-hidden="true">
          {WAVE.map((h, i) => (
            <span key={i} style={{ height: h, animationDelay: `${0.75 + i * 0.035}s`, "--rest": 4 / h } as React.CSSProperties} />
          ))}
        </div>

        <h1 className="welcome-name" aria-label="ASHA Saathi">
          <span aria-hidden="true">ASHA</span> <span aria-hidden="true">Saathi</span>
        </h1>

        {returning ? (
          <p className="welcome-promise" role="status">{greeting}</p>
        ) : (
          <p key={line} lang={promise.lang} className="welcome-promise">{promise.text}</p>
        )}
      </div>

      <div className="welcome-foot" data-hidden={returning !== false}>
        {returning === false && (
          <>
            <button type="button" onClick={onStart} className="btn-accent w-full !min-h-[60px] !text-[18px]">
              Get started
              <ArrowRight size={20} aria-hidden="true" />
            </button>
            <p className="flex items-center justify-center gap-2 text-[13.5px] text-ink-soft">
              <WifiOff size={15} aria-hidden="true" />
              Works without internet
            </p>
          </>
        )}
      </div>
    </main>
  );
}
