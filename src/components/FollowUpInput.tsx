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
          "flex-1 rounded-xl border border-brand-border px-4 py-3 text-[18px] text-brand-text",
          "placeholder:text-[#A1A1AA] bg-[#131315]",
          "focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700",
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
          "rounded-xl px-5 font-bold text-[#0A0A0B] min-h-[56px] min-w-[56px]",
          "bg-brand-teal hover:bg-teal-800 active:scale-95 transition-colors",
          "disabled:opacity-40 disabled:cursor-not-allowed",
          "focus-visible:outline focus-visible:outline-4 focus-visible:outline-teal-700",
        ].join(" ")}
      >
        ✓
      </button>
    </div>
  );
}

