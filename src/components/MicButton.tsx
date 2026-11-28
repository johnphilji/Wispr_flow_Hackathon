/**
 * MicButton – large voice input control with idle / listening / error states.
 * Respects prefers-reduced-motion for the pulsing ring via .mic-ring in globals.css.
 */

"use client";

import React from "react";

export type MicState = "idle" | "listening" | "error";

interface MicButtonProps {
  state: MicState;
  onStart: () => void;
  onStop: () => void;
  disabled?: boolean;
}

export function MicButton({ state, onStart, onStop, disabled }: MicButtonProps) {
  const isListening = state === "listening";
  const isError = state === "error";

  function handleClick() {
    if (disabled) return;
    if (isListening) {
      onStop();
    } else {
      onStart();
    }
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex items-center justify-center">
        {/* Pulsing listening ring (respects prefers-reduced-motion) */}
        {isListening && (
          <span
            aria-hidden="true"
            className="mic-ring absolute rounded-full border-4 border-teal-700"
            style={{ width: 96, height: 96 }}
          />
        )}
        <button
          type="button"
          onClick={handleClick}
          disabled={disabled}
          aria-pressed={isListening}
          aria-label={
            isListening
              ? "Sunna band karein / Stop listening"
              : "Bolna shuru karein / Start speaking"
          }
          className={[
            "relative z-10 flex items-center justify-center rounded-full transition-colors",
            "w-[76px] h-[76px] min-w-[76px] min-h-[76px]",
            "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-teal-700",
            disabled
              ? "bg-gray-300 text-gray-500 cursor-not-allowed"
              : isListening
              ? "bg-brand-error text-white"
              : isError
              ? "bg-brand-warning text-white hover:opacity-90"
              : "bg-brand-teal text-white hover:bg-teal-800 active:scale-95",
          ].join(" ")}
        >
          {isListening ? <StopIcon /> : <MicIcon />}
        </button>
      </div>

      <p className="text-[18px] font-semibold text-center text-brand-text leading-snug">
        {disabled
          ? "Voice input uplabdh nahi / Unavailable"
          : isListening
          ? "Sun raha hoon… rukne ke liye dabao"
          : isError
          ? "Dobara bolne ke liye dabao"
          : "Mic dabao – bolna shuru karein"}
      </p>
      {!disabled && (
        <p className="text-[14px] text-gray-500 -mt-2">
          {isListening ? "Listening… tap to stop" : "Tap to start speaking"}
        </p>
      )}
    </div>
  );
}

function MicIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      width={32}
      height={32}
      aria-hidden="true"
    >
      <path d="M12 1a4 4 0 0 1 4 4v6a4 4 0 1 1-8 0V5a4 4 0 0 1 4-4zm-1 15.93A7.001 7.001 0 0 1 5 11H3a9 9 0 0 0 8 8.94V23h2v-3.06A9 9 0 0 0 21 11h-2a7 7 0 0 1-6 6.93z" />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      width={30}
      height={30}
      aria-hidden="true"
    >
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </svg>
  );
}
