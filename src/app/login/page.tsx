"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Globe,
  History,
  Loader2,
  Lock,
  Mail,
  Mic,
  Smartphone,
  WifiOff,
} from "lucide-react";
import { Ribbon } from "@/components/Ribbon";
import { ThemeToggle } from "@/components/ThemeToggle";
import { signIn, signUp, useSync } from "@/lib/sync/manager";
import { isSupabaseConfigured } from "@/lib/sync/supabase";
import { LANG_OPTIONS } from "@/lib/lang";
import { getLocaleStrings, getTranslations, useAppLang } from "@/lib/i18n";

const LOCAL_ACCESS_KEY = "asha.local_access";

export default function LoginPage() {
  const router = useRouter();
  const [lang, setLang] = useAppLang();
  const t = getTranslations(lang);
  const L = getLocaleStrings(lang).login;
  const loc = getLocaleStrings(lang);
  const sync = useSync();

  const [cloudReady, setCloudReady] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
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
    try {
      localStorage.setItem(LOCAL_ACCESS_KEY, "1");
    } catch {
      // ignore
    }
    router.replace("/dashboard");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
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

  const featurePills = [
    {
      label: loc.nav.voice,
      sub: t.landing.features[0]?.title ?? "Live register",
      icon: <Mic size={16} />,
      tone: "bg-[var(--mint)] text-[var(--accent-text)]",
    },
    {
      label: loc.nav.people,
      sub: t.landing.features[1]?.title ?? "Household continuity",
      icon: <History size={16} />,
      tone: "bg-[var(--lavender)] text-[var(--lavender-dk)]",
    },
    {
      label: loc.sync.savedOnDevice,
      sub: t.landing.features[4]?.title ?? "Offline ready",
      icon: <Smartphone size={16} />,
      tone: "bg-[var(--peach)] text-[var(--peach-dk)]",
    },
  ];

  return (
    <div className="min-h-dvh bg-bg text-ink flex flex-col relative isolate overflow-hidden">
      <Ribbon className="opacity-35 pointer-events-none" />

      {/* Top Header */}
      <header className="relative z-10 mx-auto w-full max-w-[1160px] px-4 sm:px-8 pt-5 pb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="rounded-2xl bg-surface p-1.5 border border-line shadow-xs shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="ASHA Saathi logo"
              width={32}
              height={32}
              className="h-8 w-8 object-contain"
            />
          </div>
          <span className="font-display font-bold uppercase text-[17px] sm:text-[19px] tracking-[-0.03em] text-ink truncate">
            ASHA Saathi
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <ThemeToggle variant="pill" />
        </div>
      </header>

      {/* Main Split Editorial Layout */}
      <main className="relative z-10 flex-1 mx-auto w-full max-w-[1160px] px-4 sm:px-8 py-6 sm:py-10 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Hero Story */}
          <section className="lg:col-span-6 space-y-5 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-ink-soft shadow-xs">
              <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
              {t.landing.eyebrow}
            </div>

            <div className="flex lg:hidden justify-center">
              <div className="rounded-[26px] bg-surface p-2.5 shadow-sm border border-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo.png"
                  alt="ASHA Saathi logo"
                  width={80}
                  height={80}
                  className="h-20 w-20 object-contain"
                />
              </div>
            </div>

            <h1 className="font-display text-[32px] sm:text-[44px] lg:text-[50px] font-bold tracking-[-0.03em] leading-[1.08] text-ink">
              {L.welcomeTitle}
            </h1>
            <p className="text-[16px] sm:text-[18px] text-ink-soft max-w-lg mx-auto lg:mx-0 leading-relaxed">
              {L.welcomeSub}
            </p>

            {/* Supporting pastel feature cards */}
            <div className="hidden sm:grid grid-cols-3 gap-3 pt-2 max-w-xl mx-auto lg:mx-0">
              {featurePills.map((fp) => (
                <div
                  key={fp.label}
                  className="rounded-2xl border border-line bg-surface p-3.5 text-left space-y-2 shadow-xs"
                >
                  <span className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${fp.tone}`}>
                    {fp.icon}
                  </span>
                  <div className="text-[13px] font-bold text-ink leading-tight">{fp.sub}</div>
                  <div className="text-[11.5px] text-ink-soft truncate">{fp.label}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Right Auth & Language Card */}
          <section className="lg:col-span-6 w-full max-w-[460px] mx-auto lg:ml-auto space-y-4">
            {/* Language Picker */}
            <div className="rounded-[22px] bg-surface border border-line p-3.5 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-soft">
                  <Globe size={14} className="text-[var(--accent-text)]" />
                  {L.chooseLang}
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
                  {LANG_OPTIONS.find((o) => o.code === lang)?.bcp47}
                </span>
              </div>
              <div
                className="flex flex-wrap gap-1.5"
                role="group"
                aria-label={L.chooseLang}
              >
                {LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      setLang(opt.code);
                      setError(null);
                    }}
                    aria-pressed={lang === opt.code}
                    className={`px-3 py-1.5 min-h-[38px] rounded-full text-[13px] font-semibold transition-all ${
                      lang === opt.code
                        ? "bg-[var(--brand)] text-[var(--brand-text)] shadow-xs"
                        : "bg-bg-deep text-ink hover:border-line border border-transparent"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Offline indicator */}
            {!online && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-2xl border border-[var(--amber-dk)]/25 bg-[var(--amber-soft)] px-4 py-3 text-[13.5px] text-[var(--amber-dk)]"
              >
                <WifiOff size={18} className="shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">{L.offlineTitle}</p>
                  <p className="mt-0.5">{sync.user ? L.offlineOpening : L.offlineNeedNet}</p>
                </div>
              </div>
            )}

            {/* Main Surface Card */}
            <div className="rounded-[26px] bg-surface border border-line p-5 sm:p-6 shadow-md space-y-5">
              {cloudReady && (
                <>
                  <div className="grid grid-cols-2 rounded-full bg-bg-deep p-1 border border-line">
                    <button
                      type="button"
                      onClick={() => {
                        setMode("signin");
                        setError(null);
                      }}
                      className={`min-h-[40px] rounded-full text-[13.5px] font-semibold transition-all ${
                        mode === "signin"
                          ? "bg-surface text-ink shadow-xs"
                          : "text-ink-soft hover:text-ink"
                      }`}
                    >
                      {L.signInTab}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("signup");
                        setError(null);
                      }}
                      className={`min-h-[40px] rounded-full text-[13.5px] font-semibold transition-all ${
                        mode === "signup"
                          ? "bg-surface text-ink shadow-xs"
                          : "text-ink-soft hover:text-ink"
                      }`}
                    >
                      {L.signUpTab}
                    </button>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                    <div className="space-y-1.5">
                      <label htmlFor="login-email" className="block text-[13.5px] font-semibold text-ink">
                        {L.emailLabel}
                      </label>
                      <div className="relative flex items-center">
                        <Mail size={17} className="absolute left-3.5 text-ink-faint pointer-events-none" />
                        <input
                          id="login-email"
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="asha@example.org"
                          className="w-full min-h-[48px] rounded-xl border border-[var(--border-medium)] bg-bg pl-10 pr-3.5 text-[16px] text-ink placeholder:text-ink-faint focus:border-[var(--accent-text)] focus:bg-surface outline-none transition-colors"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="login-password" className="block text-[13.5px] font-semibold text-ink">
                        {L.passwordLabel}
                      </label>
                      <div className="relative flex items-center">
                        <Lock size={17} className="absolute left-3.5 text-ink-faint pointer-events-none" />
                        <input
                          id="login-password"
                          type="password"
                          autoComplete={mode === "signup" ? "new-password" : "current-password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full min-h-[48px] rounded-xl border border-[var(--border-medium)] bg-bg pl-10 pr-3.5 text-[16px] text-ink placeholder:text-ink-faint focus:border-[var(--accent-text)] focus:bg-surface outline-none transition-colors"
                          required
                        />
                      </div>
                    </div>

                    {error && (
                      <div
                        role="alert"
                        className="rounded-xl bg-[var(--red-soft)] px-3.5 py-2.5 text-[13.5px] font-medium text-[var(--red-dk)]"
                      >
                        {error}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting || !online}
                      className="btn-accent w-full !min-h-[50px] text-[15.5px] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {submitting ? (
                        <>
                          <Loader2 size={18} className="animate-spin" />
                          {L.signingIn}
                        </>
                      ) : (
                        <>
                          {mode === "signup" ? L.signUpBtn : L.signInBtn}
                          <ArrowRight size={17} />
                        </>
                      )}
                    </button>
                  </form>

                  <div className="relative py-0.5 flex items-center">
                    <div className="flex-1 border-t border-line" />
                  </div>
                </>
              )}

              {/* Direct Local Workspace Entry */}
              <div className="space-y-2 text-center">
                <button
                  type="button"
                  onClick={enterLocalWorkspace}
                  className={
                    cloudReady
                      ? "btn-secondary w-full !min-h-[48px] text-[14.5px] px-4"
                      : "btn-accent w-full !min-h-[50px] text-[15.5px] px-4"
                  }
                >
                  <Smartphone size={17} />
                  <span>{L.continueLocalBtn}</span>
                </button>
                <p className="text-[12.5px] text-ink-soft leading-snug">{L.continueLocalHint}</p>
              </div>
            </div>

            <p className="text-center text-[12.5px] text-ink-faint">
              {L.footerNote}
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
