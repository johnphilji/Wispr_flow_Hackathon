"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Globe, Loader2, Lock, Mail, Smartphone, WifiOff } from "lucide-react";
import { signIn, signUp, useSync } from "@/lib/sync/manager";
import { LANG_OPTIONS } from "@/lib/lang";
import { getLocaleStrings, getTranslations, useAppLang } from "@/lib/i18n";

const LOCAL_ACCESS_KEY = "asha.local_access";

export default function LoginPage() {
  const router = useRouter();
  const [lang, setLang] = useAppLang();
  const t = getTranslations(lang);
  const L = getLocaleStrings(lang).login;
  const sync = useSync();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [online, setOnline] = useState(true);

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
    const errCode = mode === "signup"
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

  return (
    <main className="min-h-dvh bg-[#FAFAF7] text-[#101010] flex flex-col items-center justify-center px-4 py-6">
      <div className="w-full max-w-[440px] space-y-5">
        {/* Top Language Selector (pure selected language, zero mixing) */}
        <section aria-label={L.chooseLang} className="rounded-2xl bg-white border border-[#E8E7E1] p-3 shadow-xs">
          <div className="flex items-center justify-center gap-1.5 text-[12px] font-semibold text-[#4D4D54] mb-2">
            <Globe size={14} className="text-[#176B62]" />
            <span>{L.chooseLang}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5" role="group" aria-label={L.chooseLang}>
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => {
                  setLang(opt.code);
                  setError(null);
                }}
                aria-pressed={lang === opt.code}
                className={`px-3 py-1.5 min-h-[38px] rounded-full text-[13px] font-semibold transition-colors ${
                  lang === opt.code
                    ? "bg-[#101010] text-white"
                    : "bg-[#F0F0F0] text-[#101010] hover:bg-[#E4E4E7]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="rounded-[24px] bg-white p-2.5 shadow-sm border border-[#E8E7E1]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="ASHA Saathi logo"
              width={80}
              height={80}
              className="h-20 w-20 object-contain"
            />
          </div>
          <div>
            <h1 className="font-display text-[26px] sm:text-[30px] font-bold tracking-[-0.025em] text-[#101010] leading-tight">
              {L.welcomeTitle}
            </h1>
            <p className="mt-1.5 text-[15px] text-[#4D4D54]">
              {L.welcomeSub}
            </p>
          </div>
        </div>

        {/* Offline Banner */}
        {!online && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl border border-[#824600]/20 bg-[#FEF3D6] px-4 py-3 text-[13.5px] text-[#824600]"
          >
            <WifiOff size={18} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">{L.offlineTitle}</p>
              <p className="mt-0.5">{sync.user ? L.offlineOpening : L.offlineNeedNet}</p>
            </div>
          </div>
        )}

        {/* Auth Card + Local Mode Option */}
        <div className="rounded-[24px] bg-white border border-[#E8E7E1] p-5 sm:p-6 shadow-sm space-y-4">
          {sync.configured && (
            <>
              <div className="grid grid-cols-2 rounded-full bg-[#F0F0F0] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setError(null);
                  }}
                  className={`min-h-[38px] rounded-full text-[13.5px] font-semibold transition-colors ${
                    mode === "signin" ? "bg-white text-[#101010] shadow-xs" : "text-[#4D4D54]"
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
                  className={`min-h-[38px] rounded-full text-[13.5px] font-semibold transition-colors ${
                    mode === "signup" ? "bg-white text-[#101010] shadow-xs" : "text-[#4D4D54]"
                  }`}
                >
                  {L.signUpTab}
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                <div className="space-y-1">
                  <label htmlFor="login-email" className="block text-[13.5px] font-semibold text-[#101010]">
                    {L.emailLabel}
                  </label>
                  <div className="relative flex items-center">
                    <Mail size={17} className="absolute left-3.5 text-[#777777] pointer-events-none" />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="asha@example.org"
                      className="w-full min-h-[48px] rounded-xl border border-[#D3D1C8] bg-[#FAFAF7] pl-10 pr-3.5 text-[16px] text-[#101010] focus:border-[#176B62] focus:bg-white outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="login-password" className="block text-[13.5px] font-semibold text-[#101010]">
                    {L.passwordLabel}
                  </label>
                  <div className="relative flex items-center">
                    <Lock size={17} className="absolute left-3.5 text-[#777777] pointer-events-none" />
                    <input
                      id="login-password"
                      type="password"
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full min-h-[48px] rounded-xl border border-[#D3D1C8] bg-[#FAFAF7] pl-10 pr-3.5 text-[16px] text-[#101010] focus:border-[#176B62] focus:bg-white outline-none"
                      required
                    />
                  </div>
                </div>

                {error && (
                  <div role="alert" className="rounded-xl bg-[#FEE8E6] px-3.5 py-2.5 text-[13.5px] font-medium text-[#B42318]">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || !online}
                  className="w-full min-h-[48px] rounded-full bg-[#8AF0A7] text-[#101010] font-semibold text-[15.5px] inline-flex items-center justify-center gap-2 hover:bg-[#36D989] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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

              <div className="relative py-1 flex items-center">
                <div className="flex-1 border-t border-[#E8E7E1]" />
              </div>
            </>
          )}

          {/* Direct Local Workspace Entry (no account / offline / demo) */}
          <div className="space-y-2 text-center">
            <button
              type="button"
              onClick={enterLocalWorkspace}
              className="w-full min-h-[48px] rounded-full border border-[#D3D1C8] bg-[#FAFAF7] text-[#101010] font-semibold text-[14.5px] inline-flex items-center justify-center gap-2 hover:bg-[#F0F0F0] transition-colors px-4"
            >
              <Smartphone size={17} />
              <span>{L.continueLocalBtn}</span>
            </button>
            <p className="text-[12.5px] text-[#4D4D54]">{L.continueLocalHint}</p>
          </div>
        </div>

        <p className="text-center text-[12.5px] text-[#777777]">
          {L.footerNote}
        </p>
      </div>
    </main>
  );
}
