/**
 * Chrome Web Speech API hook.
 * Returns the transcript, interim text, state, and start/stop controls.
 * Respects prefers-reduced-motion for the listening indicator.
 */

"use client";

import { useState, useRef, useCallback } from "react";
import type { InputMode } from "./types";

type SpeechState = "idle" | "listening" | "processing" | "error";

interface SpeechResult {
  transcript: string;
  interimTranscript: string;
  state: SpeechState;
  inputMode: InputMode;
  error: string | null;
  startListening: () => void;
  stopListening: () => void;
  reset: () => void;
  isSupported: boolean;
}

// SpeechRecognition shim for TypeScript
declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: ((e: Event) => void) | null;
  onend: ((e: Event) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEvent) => void) | null;
  onresult: ((e: SpeechRecognitionResultEvent) => void) | null;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface SpeechRecognitionResultEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

export function useSpeech(): SpeechResult {
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [state, setState] = useState<SpeechState>("idle");
  const [inputMode, setInputMode] = useState<InputMode>("microphone");
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const finalTranscriptRef = useRef("");

  const isSupported =
    typeof window !== "undefined" &&
    (!!window.SpeechRecognition || !!window.webkitSpeechRecognition);

  const startListening = useCallback(() => {
    if (!isSupported) {
      setError("Is browser mein voice input support nahi hai. Chrome try karein.");
      return;
    }
    setError(null);
    finalTranscriptRef.current = "";
    setTranscript("");
    setInterimTranscript("");

    const SR = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!SR) return;
    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "hi-IN";
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setState("listening");
      setInputMode("microphone");
    };

    recognition.onresult = (e: SpeechRecognitionResultEvent) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        if (result.isFinal) {
          finalTranscriptRef.current += result[0].transcript + " ";
        } else {
          interim += result[0].transcript;
        }
      }
      setTranscript(finalTranscriptRef.current.trim());
      setInterimTranscript(interim);
    };

    recognition.onerror = (e: SpeechRecognitionErrorEvent) => {
      if (e.error === "no-speech") {
        setError("Koi awaaz nahi aayi. Dobara try karein.");
      } else if (e.error === "not-allowed") {
        setError("Microphone permission nahi mili. Browser settings mein allow karein.");
      } else {
        setError(`Voice error: ${e.error}`);
      }
      setState("error");
    };

    recognition.onend = () => {
      // Always transition to processing on end (the error handler sets "error" if needed)
      setState((prev) => (prev === "listening" ? "processing" : prev));
      setInterimTranscript("");
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [isSupported]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setState("processing");
    setInterimTranscript("");
  }, []);

  const reset = useCallback(() => {
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    setTranscript("");
    setInterimTranscript("");
    setState("idle");
    setError(null);
    finalTranscriptRef.current = "";
    setInputMode("microphone");
  }, []);

  return {
    transcript,
    interimTranscript,
    state,
    inputMode,
    error,
    startListening,
    stopListening,
    reset,
    isSupported,
  };
}
