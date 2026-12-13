/** /welcome – Third opening screen: choose ASHA Worker (-> /login) or Citizen (-> /citizen), matching the /language card design. */

"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Check, Mic } from "lucide-react";
import { getLocaleStrings, useAppLang } from "@/lib/i18n";
import { welcomeCopy } from "@/lib/welcomeCopy";

type RoleChoice = "asha" | "citizen";

export default function WelcomeRolePage() {
  const router = useRouter();
  const [lang] = useAppLang();
  const c = welcomeCopy(lang);
  const W = getLocaleStrings(lang).welcome;
  const [role, setRole] = useState<RoleChoice | null>(null);

  useEffect(() => {
    router.prefetch("/login");
    router.prefetch("/citizen");
    try {
      const saved = localStorage.getItem("asha.role");
      if (saved === "asha" || saved === "citizen") setRole(saved);
    } catch {
      // ignore
    }
  }, [router]);

  function selectRole(next: RoleChoice) {
    setRole(next);
    try {
      localStorage.setItem("asha.role", next);
    } catch {
      // ignore
    }
  }

  function handleContinue() {
    if (!role) return;
    if (role === "asha") router.push("/login");
    else router.push("/citizen");
  }

  const options: {
    id: RoleChoice;
    icon: React.ReactNode;
    title: string;
    desc: string;
  }[] = [
    {
      id: "asha",
      icon: <Mic size={22} strokeWidth={2.2} aria-hidden="true" />,
      title: W.ashaTitle,
      desc: W.ashaDesc,
    },
    {
      id: "citizen",
      icon: <BookOpen size={22} strokeWidth={2.2} aria-hidden="true" />,
      title: W.citizenTitle,
      desc: W.citizenDesc,
    },
  ];

  return (
    <main className="opening">
      <header className="opening-bar">
        <button
          type="button"
          onClick={() => router.push("/language")}
          aria-label={c.back}
          className="opening-icon"
        >
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
      </header>

      <div className="opening-body">
        <div className="space-y-1.5">
          <h1 className="opening-title">{W.title}</h1>
          <p className="text-[16px] text-ink-soft">{W.subtitle}</p>
        </div>

        <fieldset className="lang-list">
          <legend className="sr-only">{W.title}</legend>
          {options.map((opt, i) => (
            <label
              key={opt.id}
              className="lang-card"
              data-on={role === opt.id}
              style={{ animationDelay: `${i * 55}ms` }}
            >
              <input
                type="radio"
                name="user-role"
                value={opt.id}
                checked={role === opt.id}
                onChange={() => selectRole(opt.id)}
                className="sr-only"
              />
              <span className="lang-letter" aria-hidden="true">
                {opt.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="lang-name">{opt.title}</span>
                <span className="lang-hint">{opt.desc}</span>
              </span>
              <span className="lang-check" aria-hidden="true">
                {role === opt.id ? <Check size={18} strokeWidth={3} /> : null}
              </span>
            </label>
          ))}
        </fieldset>

        <p className="text-[13.5px] text-ink-faint text-center pt-1">{W.note}</p>
      </div>

      <div className="opening-foot">
        <button
          type="button"
          disabled={!role}
          onClick={handleContinue}
          className="btn-accent w-full !min-h-[60px] !text-[18px]"
        >
          {role === "asha" ? W.ashaCta : role === "citizen" ? W.citizenCta : c.continue}
          <ArrowRight size={20} aria-hidden="true" />
        </button>
      </div>
    </main>
  );
}
