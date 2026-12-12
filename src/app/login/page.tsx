"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Lock, Mail, WifiOff } from "lucide-react";
import { signIn, useSync } from "@/lib/sync/manager";
import { getTranslations, useAppLang } from "@/lib/i18n";

export default function LoginPage() {
  const router = useRouter();
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const sync = useSync();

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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!online) {
      setError("Internet connection is required for initial sign-in.");
      return;
    }
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setSubmitting(true);
    const errCode = await signIn(email.trim(), password);
    setSubmitting(false);

    if (errCode) {
      setError(t.off.sync.err[errCode] ?? "Sign-in failed. Please try again.");
      return;
    }

    router.replace("/dashboard");
  }

  return (
    <main className="min-h-dvh bg-[#FAFAF7] text-[#101010] flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-[420px] space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="rounded-[24px] bg-white p-2.5 shadow-sm border border-[#E8E7E1]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="ASHA Saathi logo"
              width={84}
              height={84}
              className="h-20 w-20 object-contain"
            />
          </div>
          <div>
            <h1 className="font-display text-[28px] sm:text-[32px] font-bold tracking-[-0.025em] text-[#101010]">
              Welcome to ASHA Saathi
            </h1>
            <p className="mt-1.5 text-[15px] text-[#4D4D54]">
              Your work, your community, always connected.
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
              <p className="font-semibold">You are offline</p>
              <p className="mt-0.5">
                {sync.user
                  ? "Opening your locally saved workspace…"
                  : "An internet connection is needed for initial authentication."}
              </p>
            </div>
          </div>
        )}

        {/* Login Card */}
        <div className="rounded-[24px] bg-white border border-[#E8E7E1] p-6 shadow-sm space-y-5">
          {!sync.configured && sync.authKnown ? (
            <div className="space-y-4 text-center">
              <p className="text-[14px] text-[#4D4D54]">
                Cloud authentication is not configured on this build. You can continue with your local device workspace.
              </p>
              <button
                type="button"
                onClick={() => router.replace("/dashboard")}
                className="w-full min-h-[48px] rounded-full bg-[#8AF0A7] text-[#101010] font-semibold text-[15px] inline-flex items-center justify-center gap-2 hover:bg-[#36D989] transition-colors"
              >
                Open Local Workspace <ArrowRight size={17} />
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label htmlFor="login-email" className="block text-[13.5px] font-semibold text-[#101010]">
                  {t.off.sync.email}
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

              <div className="space-y-1.5">
                <label htmlFor="login-password" className="block text-[13.5px] font-semibold text-[#101010]">
                  {t.off.sync.password}
                </label>
                <div className="relative flex items-center">
                  <Lock size={17} className="absolute left-3.5 text-[#777777] pointer-events-none" />
                  <input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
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
                className="w-full min-h-[50px] rounded-full bg-[#8AF0A7] text-[#101010] font-semibold text-[15.5px] inline-flex items-center justify-center gap-2 hover:bg-[#36D989] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    {t.off.sync.signingIn}
                  </>
                ) : (
                  <>
                    {t.off.sync.signIn}
                    <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>
          )}
        </div>

        <p className="text-center text-[12.5px] text-[#777777]">
          Records stay saved on this device even when offline.
        </p>
      </div>
    </main>
  );
}
