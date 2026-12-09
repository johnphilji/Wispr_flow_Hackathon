/**
 * ThemeToggle – Animated Sun/Moon pill toggle for Light & Dark mode.
 * Triggers a radial circle reveal originating from the button center (100% offline).
 */

"use client";

import React from "react";
import { Moon, Sun } from "lucide-react";
import { useAppTheme } from "@/lib/theme";

interface ThemeToggleProps {
  variant?: "pill" | "topbar";
}

export function ThemeToggle({ variant = "topbar" }: ThemeToggleProps) {
  const [theme, , toggleTheme] = useAppTheme();
  const isDark = theme === "dark";

  const baseClass =
    variant === "pill"
      ? "!min-h-[34px] w-[34px] rounded-full border border-line bg-surface hover:border-[var(--border-medium)]"
      : "rounded-lg border border-line bg-surface hover:bg-bg-deep w-9 !min-h-[36px]";

  return (
    <button
      type="button"
      onClick={(e) => toggleTheme(e.currentTarget)}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={!isDark}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={`inline-flex items-center justify-center text-ink-soft hover:text-ink transition-all duration-200 active:scale-95 shrink-0 ${baseClass}`}
    >
      <span className="relative flex items-center justify-center w-4 h-4 overflow-hidden">
        <Sun
          size={15}
          aria-hidden="true"
          className={`absolute transition-all duration-300 ease-out ${
            isDark
              ? "opacity-100 rotate-0 scale-100 text-[var(--amber-dk)]"
              : "opacity-0 -rotate-90 scale-0"
          }`}
        />
        <Moon
          size={15}
          aria-hidden="true"
          className={`absolute transition-all duration-300 ease-out ${
            !isDark
              ? "opacity-100 rotate-0 scale-100"
              : "opacity-0 rotate-90 scale-0"
          }`}
        />
      </span>
    </button>
  );
}
