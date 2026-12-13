/**
 * /citizen – Health guide for families: emergency numbers, danger signs, words and schemes.
 * No account. Must never import household, visit or referral data; a test checks this file.
 */

"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Globe, Phone } from "lucide-react";
import { HealthGuide } from "@/components/HealthGuide";
import { LogoMark } from "@/components/WelcomeScreen";
import { HELPLINES } from "@/lib/emergency";
import { useAppLang } from "@/lib/i18n";
import { LANG_OPTIONS, type AppLang } from "@/lib/lang";
import { guideCopy, sosCopy } from "@/lib/sosCopy";
import { stopSpeaking } from "@/lib/speak";
import { welcomeCopy } from "@/lib/welcomeCopy";

export default function CitizenPage() {
  const router = useRouter();
  const [lang, setLang] = useAppLang();
  const c = sosCopy(lang);
  const g = guideCopy(lang);
  return (
    <main className="min-h-dvh bg-bg text-ink">
      <div className="w-full max-w-[640px] mx-auto px-4 py-4 space-y-4 min-w-0">
        <header className="flex items-center justify-between gap-3">
          <LogoMark className="w-[64px] shrink-0" />
          <label className="inline-flex items-center gap-2 min-h-[48px] px-3 rounded-full border border-line bg-surface min-w-0">
            <Globe size={17} className="shrink-0" aria-hidden="true" />
            <select
              aria-label={welcomeCopy(lang).changeLang}
              value={lang}
              onChange={(e) => {
                stopSpeaking();
                setLang(e.target.value as AppLang);
              }}
              className="bg-surface text-ink text-[15px] font-semibold min-w-0 min-h-[44px]"
            >
              {LANG_OPTIONS.map((o) => <option key={o.code} value={o.code}>{o.label}</option>)}
            </select>
          </label>
        </header>

        <div>
          <h1 className="opening-title">{g.citizen}</h1>
          <p className="text-[15px] text-ink-soft">{g.citizenSub} {g.privacy}</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {HELPLINES.slice(0, 4).map((n) => (
            <a
              key={n}
              href={`tel:${n}`}
              className={`flex items-center gap-3 min-h-[76px] px-3 py-2 rounded-2xl border min-w-0 ${n === "112" ? "bg-[var(--red-soft)] text-[var(--red-dk)] border-[var(--red-dk)]" : "bg-surface border-line"}`}
            >
              <Phone size={20} className="shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-[21px] font-bold leading-tight">{n}</span>
                <span className="block text-[12.5px] leading-snug break-words">{c.lines[n]}</span>
              </span>
            </a>
          ))}
        </div>

        <HealthGuide lang={lang} first="danger" listen />

        <button type="button" onClick={() => router.push("/login")} className="btn-ghost w-full min-h-[48px] justify-center">{g.asha}</button>
      </div>
    </main>
  );
}
