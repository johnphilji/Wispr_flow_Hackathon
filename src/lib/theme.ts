/**
 * theme.ts – Seamless offline-safe light/dark theme persistence & smooth animated transitions.
 * Uses localStorage ("asha.theme") + View Transitions circular radial reveal (with CSS fade fallback).
 */

"use client";

import { useEffect, useState } from "react";

export type AppTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "asha.theme";
export const THEME_CHANGE_EVENT = "asha-theme-change";

type DocumentWithVT = Document & {
  startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> };
};

export function getStoredTheme(): AppTheme | null {
  if (typeof window === "undefined") return null;
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    return val === "light" || val === "dark" ? val : null;
  } catch {
    return null;
  }
}

export function resolveActiveTheme(): AppTheme {
  const stored = getStoredTheme();
  if (stored) return stored;
  return "dark";
}

export function applyThemeToDocument(theme: AppTheme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
}

export function setAppTheme(theme: AppTheme): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors (e.g. private browsing / quota)
  }
  applyThemeToDocument(theme);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<AppTheme>(THEME_CHANGE_EVENT, { detail: theme }));
  }
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Toggle between Light and Dark mode with a radial circle reveal originating from `originEl`
 * via the browser View Transitions API, falling back smoothly to CSS cross-fade transitions.
 * Respects `prefers-reduced-motion`. Works 100% offline.
 */
export function toggleAppThemeAnimated(originEl?: HTMLElement | null): AppTheme {
  const current: AppTheme =
    typeof document !== "undefined" &&
    (document.documentElement.dataset.theme === "light" ||
      document.documentElement.dataset.theme === "dark")
      ? (document.documentElement.dataset.theme as AppTheme)
      : resolveActiveTheme();
  const next: AppTheme = current === "dark" ? "light" : "dark";

  if (typeof document === "undefined" || prefersReducedMotion()) {
    setAppTheme(next);
    return next;
  }

  const doc = document as DocumentWithVT;

  if (typeof doc.startViewTransition === "function") {
    let x = window.innerWidth / 2;
    let y = 32;
    if (originEl && typeof originEl.getBoundingClientRect === "function") {
      const rect = originEl.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    try {
      const transition = doc.startViewTransition(() => {
        setAppTheme(next);
      });
      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 420,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            }
          );
        })
        .catch(() => {
          // Non-fatal if view transition is skipped
        });
      return next;
    } catch {
      // Fall through to CSS class transition
    }
  }

  // Fallback smooth CSS property cross-fade
  const root = document.documentElement;
  root.classList.add("theme-animating");
  setAppTheme(next);
  window.setTimeout(() => {
    root.classList.remove("theme-animating");
  }, 360);
  return next;
}

export function useAppTheme(): [
  AppTheme,
  (next: AppTheme) => void,
  (originEl?: HTMLElement | null) => void,
] {
  const [theme, setThemeState] = useState<AppTheme>("dark");

  useEffect(() => {
    const current =
      document.documentElement.dataset.theme === "dark" ||
      document.documentElement.dataset.theme === "light"
        ? (document.documentElement.dataset.theme as AppTheme)
        : resolveActiveTheme();
    setThemeState(current);
    applyThemeToDocument(current);

    function onThemeEvent(e: Event) {
      const custom = e as CustomEvent<AppTheme>;
      if (custom.detail === "light" || custom.detail === "dark") {
        setThemeState(custom.detail);
      }
    }

    function onStorage(e: StorageEvent) {
      if (e.key === THEME_STORAGE_KEY || e.key === null) {
        const next = resolveActiveTheme();
        applyThemeToDocument(next);
        setThemeState(next);
      }
    }

    window.addEventListener(THEME_CHANGE_EVENT, onThemeEvent);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, onThemeEvent);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const update = (next: AppTheme) => {
    setThemeState(next);
    setAppTheme(next);
  };

  const toggle = (originEl?: HTMLElement | null) => {
    const next = toggleAppThemeAnimated(originEl);
    setThemeState(next);
  };

  return [theme, update, toggle];
}
