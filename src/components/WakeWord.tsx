/**
 * WakeWord – keeps "Hey Saathi" listening whenever nothing else uses the microphone or speaks,
 * and the switch for it on the home screen.
 */

"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { openGuide, WAKE } from "@/lib/guide/bus";
import { useAppLang } from "@/lib/i18n";
import { isSpeaking } from "@/lib/speak";
import { microphoneInUse, onMicrophoneNeeded } from "@/lib/speech";
import { wakeCopy } from "@/lib/tourCopy";
import { checkInstalled, getModelState, installModel, subscribeModels } from "@/lib/voice/models";
import { tone } from "@/lib/voice/tones";
import { listenForCall, setWakeOn, subscribeWake, wakeOn } from "@/lib/voice/wakeWord";

/** Opening pages and the family guide have no assistant. */
const NO_ASSISTANT = ["/", "/language", "/welcome", "/login", "/citizen"];
const CHECK_MS = 400;
/** Quiet this long before listening again, so the assistant's own microphone always goes first. */
const QUIET_CHECKS = 4;

function useWake() {
  const [on, setOn] = useState(false);
  const [models, setModels] = useState(getModelState());
  useEffect(() => {
    const update = () => {
      setOn(wakeOn());
      setModels(getModelState());
    };
    update();
    void checkInstalled();
    const off = [subscribeWake(update), subscribeModels(update)];
    return () => off.forEach((fn) => fn());
  }, []);
  return { on, installed: models.installed.hi !== undefined, busy: models.busy, error: models.error };
}

export function WakeListener() {
  const pathname = usePathname();
  const [lang] = useAppLang();
  const { on, installed } = useWake();
  const active = on && installed && !NO_ASSISTANT.includes(pathname);

  useEffect(() => {
    if (!active) return;
    let stopListening: (() => void) | null = null;
    let quiet = 0;
    let failures = 0;
    const rest = () => {
      stopListening?.();
      stopListening = null;
      quiet = 0;
    };
    const timer = setInterval(() => {
      if (document.hidden || microphoneInUse() || isSpeaking()) return rest();
      if (stopListening || ++quiet < QUIET_CHECKS) return;
      stopListening = listenForCall(lang, {
        heard: () => tone("listen"),
        ready: () => (failures = 0),
        call: (command) => {
          rest();
          openGuide(command ?? WAKE);
        },
        failed: (denied) => {
          rest();
          // Without the microphone there is nothing to wait for; a passing fault is tried again.
          if (denied || ++failures >= 3) setWakeOn(false);
        },
      });
    }, CHECK_MS);
    const off = onMicrophoneNeeded(rest);
    return () => {
      clearInterval(timer);
      off();
      rest();
    };
  }, [active, lang]);
  return null;
}

export function WakeSwitch() {
  const [lang] = useAppLang();
  const c = wakeCopy(lang);
  const { on, installed, busy, error } = useWake();
  const [tried, setTried] = useState(false);
  const loading = busy?.lang === "hi";

  async function turnOn() {
    setTried(true);
    if (installed || (await installModel("hi"))) setWakeOn(true);
  }
  return (
    <div className="pt-1 space-y-1">
      <button
        type="button"
        role="switch"
        aria-checked={on && installed}
        disabled={Boolean(busy)}
        onClick={() => (on && installed ? setWakeOn(false) : void turnOn())}
        className="inline-flex items-center gap-2.5 min-h-[44px] text-[14.5px] font-semibold text-left"
      >
        <span aria-hidden="true" className={`relative w-10 h-6 rounded-full shrink-0 ${on && installed ? "bg-[#101010]" : "bg-black/25"}`}>
          <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${on && installed ? "left-5" : "left-1"}`} />
        </span>
        {loading ? c.loading(busy!.total ? Math.round((busy!.done / busy!.total) * 100) : 0) : on && installed ? c.on : c.off}
      </button>
      <p className="text-[12.5px] opacity-80">{tried && error && !loading ? c.failed : installed ? c.note : c.size}</p>
    </div>
  );
}
