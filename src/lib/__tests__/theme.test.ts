/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  THEME_STORAGE_KEY,
  resolveActiveTheme,
  setAppTheme,
  toggleAppThemeAnimated,
} from "../theme";

describe("theme persistence and animated toggle", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.classList.remove("dark", "theme-animating");
  });

  it("defaults to dark theme when no preference is stored", () => {
    expect(resolveActiveTheme()).toBe("dark");
  });

  it("persists theme selection to localStorage and applies document attributes", () => {
    setAppTheme("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(resolveActiveTheme()).toBe("light");

    setAppTheme("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("toggles via View Transitions API when supported and not reduced-motion", () => {
    setAppTheme("dark");
    const animateMock = vi.fn();
    document.documentElement.animate = animateMock;

    const startViewTransition = vi.fn((cb: () => void) => {
      cb();
      return {
        ready: Promise.resolve(),
        finished: Promise.resolve(),
      };
    });
    (document as unknown as { startViewTransition: unknown }).startViewTransition =
      startViewTransition;

    const next = toggleAppThemeAnimated();
    expect(next).toBe("light");
    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });

  it("falls back cleanly to CSS transition class when startViewTransition is unavailable", () => {
    delete (document as unknown as { startViewTransition?: unknown }).startViewTransition;
    setAppTheme("light");

    const next = toggleAppThemeAnimated();
    expect(next).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.classList.contains("theme-animating")).toBe(true);
  });
});
