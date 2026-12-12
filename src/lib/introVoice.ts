/**
 * introVoice.ts – Saathi says the name and the promise on the opening screen.
 * Short clips made with the app's own voices, so they play at once, before any voice is downloaded.
 */

import type { AppLang } from "./lang";

export const introSrc = (lang: AppLang) => `/intro/${lang === "hinglish" ? "hi" : lang}.mp3`;

let clip: HTMLAudioElement | null = null;

export function stopIntro(): void {
  clip?.pause();
  clip = null;
}

/** Resolves true when it has been said, false when the browser wants a tap first. */
export async function playIntro(lang: AppLang): Promise<boolean> {
  stopIntro();
  if (typeof Audio === "undefined") return false;
  const mine = (clip = new Audio(introSrc(lang)));
  try {
    const ended = new Promise<void>((ok) => {
      mine.onended = mine.onpause = mine.onerror = () => ok();
    });
    await mine.play();
    await ended;
    return true;
  } catch {
    return false;
  }
}
