/** /login – Last opening screen: an account for cloud copies, or straight to work without one. */

"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Globe, Loader2, Smartphone, WifiOff } from "lucide-react";
import { LogoMark } from "@/components/WelcomeScreen";
import { signIn, signUp, useSync } from "@/lib/sync/manager";
import { isSupabaseConfigured } from "@/lib/sync/supabase";
import { getLangOption } from "@/lib/lang";
import { setLocalAccess } from "@/lib/localAccess";
import { guideCopy } from "@/lib/sosCopy";
import { askForGreeting, tourCopy } from "@/lib/tourCopy";
import { wakeAudio } from "@/lib/voice/ownVoice";
import { getWorker, setWorker } from "@/lib/worker";
import { PROMISE, welcomeCopy } from "@/lib/welcomeCopy";
import { getLocaleStrings, getTranslations, useAppLang } from "@/lib/i18n";

export default function LoginPage() {
  const router = useRouter();
  const [lang] = useAppLang();
  const c = welcomeCopy(lang);
  const t = getTranslations(lang);
  const L = getLocaleStrings(lang).login;
  const sync = useSync();

  const [cloudReady, setCloudReady] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    setCloudReady(sync.configured || isSupabaseConfigured());
  }, [sync.configured]);

  useEffect(() => {
    setOnline(typeof navigator === "undefined" || navigator.onLine !== false);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  // Returning authenticated user -> straight to dashboard
  useEffect(() => {
    if (sync.authKnown && sync.user) {
      router.replace("/dashboard");
    }
  }, [sync.authKnown, sync.user, router]);

  function enterLocalWorkspace() {
    setLocalAccess(true);
    if (name.trim()) setWorker({ ...getWorker(), name: name.trim() });
    askForGreeting();
    wakeAudio(); // this tap is what lets the greeting on the next screen make sound
    router.replace("/dashboard");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    askForGreeting();
    wakeAudio();
    setError(null);

    if (!online) {
      setError(L.errOffline);
      return;
    }
    if (!email.trim() || !password) {
      setError(L.errEmpty);
      return;
    }

    setSubmitting(true);
    const errCode =
      mode === "signup"
        ? await signUp(email.trim(), password)
        : await signIn(email.trim(), password);
    setSubmitting(false);

    if (errCode) {
      if (errCode === "bad_login") {
        setError(L.errInvalid);
      } else {
        setError(t.off.sync.err[errCode] ?? L.errInvalid);
      }
      return;
    }

    router.replace("/dashboard");
  }

  const tab = (value: "signin" | "signup", label: string) => (
    <button
      type="button"
      aria-pressed={mode === value}
      onClick={() => {
        setMode(value);
        setError(null);
      }}
      className={`min-h-[48px] px-2 rounded-full text-[15px] font-semibold transition-colors ${
        mode === value ? "bg-[var(--brand)] text-[var(--brand-text)]" : "text-ink-soft hover:text-ink"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="login-split">
    <aside className="login-side" aria-hidden="true">
      <LogoMark className="w-[min(34vw,460px)]" />
      <p>{PROMISE.find((p) => p.lang === (lang === "hinglish" ? "hi" : lang))?.text}</p>
    </aside>
    <main className="opening">
      <header className="opening-bar">
        <button type="button" onClick={() => router.push("/welcome")} aria-label={c.back} className="opening-icon">
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => router.push("/language")}
          aria-label={`${c.changeLang}: ${getLangOption(lang).label}`}
          className="inline-flex items-center gap-2 min-h-[48px] px-4 rounded-full border border-line bg-surface text-[15px] font-semibold"
        >
          <Globe size={17} aria-hidden="true" />
          {getLangOption(lang).label}
        </button>
      </header>

      <div className="opening-body justify-center !gap-5 !pb-6">
        <div className="space-y-2">
          <LogoMark className="w-[104px] mb-3 lg:hidden" />
          <h1 className="opening-title !text-[clamp(26px,7.5vw,36px)]">{L.welcomeTitle}</h1>
          <p className="text-[16px] leading-relaxed text-ink-soft">{L.welcomeSub}</p>
        </div>

        {cloudReady && !online && (
          <div role="status" className="flex items-start gap-3 rounded-2xl bg-[var(--amber-soft)] px-4 py-3.5 text-[14.5px] text-[var(--amber-dk)]">
            <WifiOff size={19} className="shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">{L.offlineTitle}</p>
              <p className="mt-0.5">{sync.user ? L.offlineOpening : L.offlineNeedNet}</p>
            </div>
          </div>
        )}

        {cloudReady && (
          <form onSubmit={handleSubmit} className="space-y-4 min-w-0" noValidate>
            <div className="grid grid-cols-2 gap-1 rounded-full bg-bg-deep p-1">
              {tab("signin", L.signInTab)}
              {tab("signup", L.signUpTab)}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-[15px] font-semibold">{L.emailLabel}</label>
              <input
                id="login-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field w-full !min-h-[56px] !text-[17px] !rounded-2xl"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-[15px] font-semibold">{L.passwordLabel}</label>
              <div className="relative">
                <input
                  id="login-password"
                  type={visible ? "text" : "password"}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field w-full !min-h-[56px] !text-[17px] !rounded-2xl !pr-14"
                />
                <button
                  type="button"
                  onClick={() => setVisible((v) => !v)}
                  aria-label={visible ? c.hidePassword : c.showPassword}
                  className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-12 w-12 items-center justify-center rounded-full text-ink-soft hover:text-ink"
                >
                  {visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-2xl bg-[var(--red-soft)] px-4 py-3 text-[14.5px] font-medium text-[var(--red-dk)]">{error}</p>
            )}

            <button type="submit" disabled={submitting || !online} className="btn-accent w-full !min-h-[60px] !text-[18px]">
              {submitting ? <Loader2 size={20} className="animate-spin" aria-hidden="true" /> : null}
              {submitting ? L.signingIn : mode === "signup" ? L.signUpBtn : L.signInBtn}
              {!submitting && <ArrowRight size={20} aria-hidden="true" />}
            </button>

            <div className="flex items-center gap-3 text-[14px] text-ink-soft" aria-hidden="true">
              <span className="flex-1 border-t border-line" />
              {c.or}
              <span className="flex-1 border-t border-line" />
            </div>
          </form>
        )}

        <div className="space-y-2.5 text-center">
          <label className="block text-left space-y-1.5">
            <span className="text-[14px] font-semibold text-ink">{tourCopy(lang).name}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="given-name" className="input-field w-full !min-h-[52px]" />
          </label>
          <button
            type="button"
            onClick={enterLocalWorkspace}
            className={`${cloudReady && online ? "btn-secondary" : "btn-accent"} w-full !min-h-[60px] !text-[17px]`}
          >
            <Smartphone size={19} className="shrink-0" aria-hidden="true" />
            {c.noAccount}
          </button>
          <p className="text-[14px] leading-relaxed text-ink-soft">{c.noAccountHint}</p>
          <button type="button" onClick={() => router.push("/citizen")} className="btn-ghost w-full min-h-[48px] justify-center !whitespace-normal">
            {guideCopy(lang).enter}
          </button>
        </div>
      </div>
    </main>
    </div>
  );
}
