/**
 * GuidedTour – After login: the first time, five spoken steps that point at the real buttons; later,
 * a hello. Both end in the Voice Guide asking what to do today. Every step is also written.
 */

"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HelpCircle, Volume2 } from "lucide-react";
import { BRIEFING, openGuide } from "@/lib/guide/bus";
import { useAppLang } from "@/lib/i18n";
import { speak, stopSpeaking } from "@/lib/speak";
import { markTourDone, takeGreeting, tourCopy } from "@/lib/tourCopy";
import { getWorker } from "@/lib/worker";

const STEPS = [
  { key: "visit", target: "/visit" },
  { key: "due", target: "/due" },
  { key: "households", target: "/households" },
  { key: "glossary", target: "/sos" },
  { key: "voice", target: "voice" },
] as const;
const PAD = 6;

/** The first one on screen: the same link is in the side bar (large) and the bottom bar (phone). */
function findTarget(target: string): HTMLElement | null {
  return (
    Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`)).find((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    }) ?? null
  );
}

export function GuidedTour() {
  const [lang] = useAppLang();
  const c = tourCopy(lang);
  const [step, setStep] = useState<number | null>(null);
  const [box, setBox] = useState<DOMRect | null>(null);
  const [name, setName] = useState("");
  const nextRef = useRef<HTMLButtonElement>(null);

  const text = step === null ? "" : `${step === 0 ? `${c.hello(name)} ${c.welcome} ` : ""}${c.steps[STEPS[step].key]}`;

  useEffect(() => {
    setName(getWorker().name.trim().split(/\s+/)[0] ?? "");
    const what = takeGreeting();
    if (!what) return;
    const timer = window.setTimeout(() => (what === "tour" ? setStep(0) : openGuide(BRIEFING)), 500);
    return () => window.clearTimeout(timer);
  }, []);

  const place = useCallback(() => {
    if (step !== null) setBox(findTarget(STEPS[step].target)?.getBoundingClientRect() ?? null);
  }, [step]);

  useEffect(() => {
    if (step === null) return;
    findTarget(STEPS[step].target)?.scrollIntoView?.({ block: "center" });
    place();
    nextRef.current?.focus();
    speak(text, lang);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, lang]);

  function finish(ask: boolean) {
    markTourDone();
    setStep(null);
    if (ask) openGuide(BRIEFING);
  }

  const last = step === STEPS.length - 1;
  const low = box !== null && box.top + box.height / 2 > window.innerHeight / 2;
  return (
    <>
      <button type="button" onClick={() => setStep(0)} className="btn-ghost gap-2 min-h-[44px] !px-2 text-[14px]">
        <HelpCircle size={17} aria-hidden="true" />
        {c.open}
      </button>
      {step !== null &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={c.open}
            className="tour no-print"
            onKeyDown={(e) => {
              if (e.key === "Escape") finish(false);
              if (e.key !== "Tab") return;
              // Keep the keyboard inside the tour.
              const all = Array.from(e.currentTarget.querySelectorAll("button"));
              const edge = e.shiftKey ? all[0] : all[all.length - 1];
              if (document.activeElement === edge) {
                e.preventDefault();
                (e.shiftKey ? all[all.length - 1] : all[0]).focus();
              }
            }}
          >
            <div
              className="tour-hole"
              data-none={!box}
              style={box ? { top: box.top - PAD, left: box.left - PAD, width: box.width + PAD * 2, height: box.height + PAD * 2 } : undefined}
            />
            <div className="tour-card" data-top={low}>
              <p className="text-[13px] text-ink-soft">{step + 1} / {STEPS.length}</p>
              <p className="text-[18px] leading-snug font-semibold text-ink" aria-live="polite">{text}</p>
              <div className="flex flex-wrap items-center gap-2">
                <button ref={nextRef} type="button" onClick={() => (last ? finish(true) : setStep(step + 1))} className="btn-accent flex-1 !min-h-[52px]">
                  {last ? c.done : c.next}
                </button>
                {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="btn-secondary !min-h-[52px]">{c.back}</button>}
                <button type="button" onClick={() => speak(text, lang)} aria-label={c.again} className="btn-ghost min-w-[48px] !min-h-[52px] justify-center">
                  <Volume2 size={19} aria-hidden="true" />
                </button>
                <button type="button" onClick={() => finish(false)} className="btn-ghost !min-h-[52px]">{c.skip}</button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
