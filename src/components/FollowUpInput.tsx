/**
 * FollowUpInput – text input for the worker to answer follow-up questions.
 * Also supports voice input for answers.
 */

"use client";

import React, { useState, useRef } from "react";

interface FollowUpInputProps {
  placeholder?: string;
  onSubmit: (answer: string) => void;
  onMicAnswer?: () => void;
  disabled?: boolean;
}

export function FollowUpInput({
  placeholder = "Yahan jawab likhein ya bolein…",
  onSubmit,
  disabled,
}: FollowUpInputProps) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && value.trim()) {
      onSubmit(value.trim());
      setValue("");
    }
  }

  function handleSubmit() {
    if (value.trim()) {
      onSubmit(value.trim());
      setValue("");
      inputRef.current?.focus();
    }
  }

  return (
    <div className="flex gap-2">
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        placeholder={placeholder}
        aria-label="Follow-up answer"
        className={[
          "flex-1 rounded-xl border border-line px-4 py-3 text-[18px] text-ink",
          "placeholder:text-ink-faint bg-surface",
          "focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary",
          "min-h-[56px]",
          disabled ? "opacity-50 cursor-not-allowed" : "",
        ].join(" ")}
      />
      <button
        type="button"
        onClick={handleSubmit}
        disabled={disabled || !value.trim()}
        aria-label="Submit answer"
        className={[
          "rounded-xl px-5 font-bold text-[var(--brand-text)] min-h-[56px] min-w-[56px]",
          "bg-primary hover:bg-primary-press active:scale-95 transition-colors",
          "disabled:opacity-40 disabled:cursor-not-allowed",
          "focus-visible:outline focus-visible:outline-4 focus-visible:outline-primary",
        ].join(" ")}
      >
        ✓
      </button>
    </div>
  );
}

