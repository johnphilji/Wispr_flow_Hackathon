/**
 * useVoiceSession – React wrapper around createVoiceSession plus mic-permission tracking.
 * Every screen that listens uses this hook, so retry, error and cleanup behave the same.
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AppLang } from "./lang";
import type { AsrEvent } from "./live/types";
import {
  createVoiceSession,
  isSpeechSupported,
  type VoiceErrorCode,
  type VoiceSession,
  type VoiceStatus,
} from "./speech";
import { useProvider, type VoiceMode } from "./voice/providers";

export type MicPermission = "granted" | "denied" | "prompt" | "unknown";

/** Mic permission where the browser exposes it; "unknown" otherwise (Firefox, older Safari). */
export function useMicPermission(): MicPermission {
  const [permission, setPermission] = useState<MicPermission>("unknown");
  useEffect(() => {
    let status: PermissionStatus | null = null;
    let cancelled = false;
    const update = () => {
      if (!cancelled && status) setPermission(status.state as MicPermission);
    };
    try {
      navigator.permissions
        ?.query({ name: "microphone" as PermissionName })
        .then((s) => {
          if (cancelled) return;
          status = s;
          update();
          s.addEventListener?.("change", update);
        })
        .catch(() => {});
    } catch {
      // Permissions API missing: stay "unknown"
    }
    return () => {
      cancelled = true;
      status?.removeEventListener?.("change", update);
    };
  }, []);
  return permission;
}

export interface UseVoiceSession {
  supported: boolean;
  /** Where recognition happens now: on this device, through the internet, or not at all. */
  voiceMode: VoiceMode;
  status: VoiceStatus;
  error: VoiceErrorCode | null;
  permission: MicPermission;
  /** True from tap to finish, including silent reconnects. */
  active: boolean;
  /** Whether the speech service returned words since this screen opened. */
  serviceOk: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export function useVoiceSession(input: {
  lang: AppLang;
  mode?: "continuous" | "single";
  onEvent: (event: AsrEvent) => void;
}): UseVoiceSession {
  const { lang, mode = "continuous" } = input;
  const [supported, setSupported] = useState(true);
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [error, setError] = useState<VoiceErrorCode | null>(null);
  const [serviceOk, setServiceOk] = useState(false);
  const permission = useMicPermission();

  const onEventRef = useRef(input.onEvent);
  onEventRef.current = input.onEvent;
  const sessionRef = useRef<VoiceSession | null>(null);

  const { provider, mode: voiceMode } = useProvider(lang);
  useEffect(() => setSupported(isSpeechSupported(lang)), [lang, provider]);

  // Closing the screen or switching language always releases the microphone.
  useEffect(
    () => () => {
      sessionRef.current?.abort();
      sessionRef.current = null;
    },
    [lang, mode]
  );

  const start = useCallback(() => {
    sessionRef.current?.abort();
    const session = createVoiceSession({
      lang,
      mode,
      onStatus: (s) => {
        if (sessionRef.current === session) setStatus(s);
      },
      onError: (e) => {
        if (sessionRef.current === session) setError(e);
      },
      onEvent: (ev) => {
        if (sessionRef.current !== session) return;
        setServiceOk(true);
        onEventRef.current(ev);
      },
    });
    sessionRef.current = session;
    session.start();
  }, [lang, mode]);

  const stop = useCallback(() => sessionRef.current?.stop(), []);
  const abort = useCallback(() => {
    sessionRef.current?.abort();
    setError(null);
  }, []);

  return {
    supported,
    voiceMode,
    status,
    error,
    permission,
    active: status === "starting" || status === "listening" || status === "reconnecting",
    serviceOk,
    start,
    stop,
    abort,
  };
}
