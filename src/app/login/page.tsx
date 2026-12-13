/** /login – Last opening screen: an account for cloud copies, or straight to work without one. */

"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, Globe, HelpCircle, Loader2, MailCheck, Smartphone, Volume2, WifiOff } from "lucide-react";
import { LogoMark } from "@/components/WelcomeScreen";
import { lastEmail, requestPasswordReset, resendConfirmation, saveNewPassword, signIn, signUp, useSync } from "@/lib/sync/manager";
import { authCopy } from "@/lib/authCopy";
import { isSupabaseConfigured } from "@/lib/sync/supabase";
import { getLangOption } from "@/lib/lang";
import { setLocalAccess } from "@/lib/localAccess";
import { lockReason } from "@/lib/sessionLock";
import { speak, stopSpeaking } from "@/lib/speak";
import { guideCopy } from "@/lib/sosCopy";
import { askForGreeting, tourCopy } from "@/lib/tourCopy";
import { wakeAudio } from "@/lib/voice/ownVoice";
import { getWorker, setWorker } from "@/lib/worker";
import { PROMISE, welcomeCopy } from "@/lib/welcomeCopy";
import { getLocaleStrings, useAppLang } from "@/lib/i18n";

/** check: the confirmation email was sent. sent: the new-password email was sent. */
type Mode = "signin" | "signup" | "forgot" | "check" | "sent" | "recover";
const MIN_PASSWORD = 6;

export default function LoginPage() {
  const router = useRouter();
  const [lang] = useAppLang();
  const c = welcomeCopy(lang);
  const a = authCopy(lang);
  const L = getLocaleStrings(lang).login;
  const sync = useSync();

  const [cloudReady, setCloudReady] = useState(false);
  // New here: create an account. Someone who has used an account on this phone: sign in.
  const [mode, setMode] = useState<Mode>("signup");
  const [note, setNote] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  /** Wrong email or password: she may have no account yet. */
  const [offerNew, setOfferNew] = useState(false);
  const [locked, setLocked] = useState<string | null>(null);

  useEffect(() => setLocked(lockReason()), [sync.user]);
  useEffect(() => () => stopSpeaking(), []);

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
    if (sync.authKnown && sync.user && !sync.recovering) {
      router.replace("/dashboard");
    }
  }, [sync.authKnown, sync.user, sync.recovering, router]);

  useEffect(() => {
    void lastEmail().then((known) => {
      if (!known) return;
      setEmail((e) => e || known);
      setMode((m) => (m === "signup" ? "signin" : m));
    });
  }, []);
  useEffect(() => {
    if (sync.recovering) go("recover");
  }, [sync.recovering]);
  useEffect(() => {
    if (!sync.linkExpired) return;
    go("signin");
    setError(a.err.link_expired);
  }, [sync.linkExpired, a]);

  // Back from the email app: try once by itself, and stay quiet if the link was not tapped yet.
  useEffect(() => {
    if (mode !== "check") return;
    const back = () => {
      if (!document.hidden) void signIn(email.trim(), password);
    };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [mode, email, password]);

  function go(next: Mode) {
    setMode(next);
    setOfferNew(false);
    setError(null);
    setNote(null);
  }

  function enterLocalWorkspace() {
    setLocalAccess(true);
    if (name.trim()) setWorker({ ...getWorker(), name: name.trim() });
    askForGreeting();
    wakeAudio(); // this tap is what lets the greeting on the next screen make sound
    router.replace("/dashboard");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNote(null);
    setOfferNew(false);
    stopSpeaking();
    const address = email.trim();
    const needsEmail = mode !== "recover";
    const needsPassword = mode !== "forgot";
    if (!online) return setError(L.errOffline);
    if ((needsEmail && !address) || (needsPassword && !password)) return setError(mode === "forgot" ? a.forgotHelp : L.errEmpty);
    if (needsEmail && !/^\S+@\S+\.\S+$/.test(address)) return setError(a.err.bad_email);
    if ((mode === "signup" || mode === "recover") && password.length < MIN_PASSWORD) return setError(a.err.weak);

    if (mode !== "forgot") {
      askForGreeting();
      wakeAudio();
    }
    setSubmitting(true);
    let result =
      mode === "signup"
        ? await signUp(address, password, name.trim())
        : mode === "forgot"
        ? await requestPasswordReset(address)
        : mode === "recover"
        ? await saveNewPassword(password)
        : await signIn(address, password);
    // She has an account already and typed its password: let her in instead of asking again.
    if (mode === "signup" && result === "exists") {
      const known = await signIn(address, password);
      result = known === "bad_login" ? "exists" : known;
      if (known === "not_confirmed") result = "confirm_email";
    }
    setSubmitting(false);

    if (mode === "signup" && (result === null || result === "confirm_email") && name.trim()) {
      setWorker({ ...getWorker(), name: name.trim() });
    }
    if (result === "confirm_email") return go("check");
    if (result === "not_confirmed" && mode === "signin") {
      go("check");
      return setError(a.err.not_confirmed);
    }
    if (result === "exists") go("signin"); // the email and password stay filled in
    if (result === "bad_login") setOfferNew(true);
    if (result) return setError(a.err[result]);
    if (mode === "forgot") return go("sent");
    router.replace("/dashboard");
  }

  /** "I have tapped it": sign in with what she typed a moment ago. */
  async function checkNow() {
    if (!password) return go("signin"); // the page was reloaded in between
    setError(null);
    setNote(null);
    setSubmitting(true);
    const code = await signIn(email.trim(), password);
    setSubmitting(false);
    if (code) setError(a.err[code]);
    else router.replace("/dashboard");
  }

  async function resend() {
    setError(null);
    setNote(null);
    setSubmitting(true);
    const code = await resendConfirmation(email.trim());
    setSubmitting(false);
    if (code) setError(a.err[code]);
    else setNote(a.resent);
  }

  const tab = (value: "signin" | "signup", label: string) => (
    <button
      type="button"
      aria-pressed={mode === value}
      onClick={() => go(value)}
      className={`min-h-[48px] px-2 rounded-full text-[15px] font-semibold transition-colors ${
        mode === value ? "bg-[var(--brand)] text-[var(--brand-text)]" : "text-ink-soft hover:text-ink"
      }`}
    >
      {label}
    </button>
  );

  const alert = error && (
    <p role="alert" className="rounded-2xl bg-[var(--red-soft)] px-4 py-3 text-[14.5px] font-medium text-[var(--red-dk)]">{error}</p>
  );
  const nameField = (
    <label className="block text-left space-y-1.5">
      <span className="block text-[15px] font-semibold text-ink">{tourCopy(lang).name}</span>
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="given-name" className="input-field w-full !min-h-[56px] !text-[17px] !rounded-2xl" />
    </label>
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
              <p className="mt-0.5">{sync.user ? L.offlineOpening : locked ? L.errOffline : L.offlineNeedNet}</p>
            </div>
          </div>
        )}

        {cloudReady && locked === "idle" && mode === "signin" && (
          <p role="status" className="rounded-2xl bg-surface border border-line px-4 py-3.5 text-[14.5px]">{a.timedOut}</p>
        )}

        {cloudReady && (mode === "check" || mode === "sent") && (
          <section className="card p-5 space-y-4 text-left min-w-0" role="status">
            <MailCheck size={30} className="text-[var(--accent-text)]" aria-hidden="true" />
            <h2 className="text-[20px] font-bold">{a.checkTitle}</h2>
            <p className="text-[15.5px] leading-relaxed text-ink-soft break-words">{mode === "check" ? a.checkHelp(email.trim()) : a.resetSent(email.trim())}</p>
            {note && <p className="flex items-center gap-2 text-[14.5px]"><CheckCircle2 size={17} aria-hidden="true" />{note}</p>}
            {alert}
            {mode === "check" && (
              <form onSubmit={(e) => { e.preventDefault(); void checkNow(); }} className="space-y-2.5">
                <button type="submit" disabled={submitting || !online} className="btn-accent w-full !min-h-[56px] !text-[17px]">
                  {submitting && <Loader2 size={20} className="animate-spin" aria-hidden="true" />}
                  {a.confirmed}
                </button>
                <button type="button" disabled={submitting || !online} onClick={() => void resend()} className="btn-secondary w-full !min-h-[52px]">
                  {a.resend}
                </button>
              </form>
            )}
            <button type="button" onClick={() => go("signin")} className="btn-ghost w-full min-h-[48px] justify-center">
              {a.backToSignIn}
            </button>
          </section>
        )}

        {cloudReady && mode !== "check" && mode !== "sent" && (
          <form onSubmit={handleSubmit} className="space-y-4 min-w-0" noValidate>
            {mode === "signin" || mode === "signup" ? (
              <div className="grid grid-cols-2 gap-1 rounded-full bg-bg-deep p-1">
                {tab("signup", L.signUpTab)}
                {tab("signin", L.signInTab)}
              </div>
            ) : (
              <div className="space-y-1">
                <h2 className="text-[20px] font-bold">{mode === "recover" ? a.newTitle : a.forgotTitle}</h2>
                {mode === "forgot" && <p className="text-[15px] text-ink-soft">{a.forgotHelp}</p>}
              </div>
            )}

            {mode === "signup" && online && (
              <details className="rounded-2xl border border-line bg-surface px-4">
                <summary className="min-h-[48px] flex items-center gap-2 cursor-pointer text-[15px] font-semibold">
                  <HelpCircle size={18} className="shrink-0 text-ink-soft" aria-hidden="true" />
                  {a.guideTitle}
                </summary>
                <ol className="list-decimal pl-5 space-y-1 text-[14.5px] leading-relaxed text-ink-soft">
                  {a.steps.map((step) => <li key={step}>{step}</li>)}
                </ol>
                <button type="button" onClick={() => speak([a.guideTitle, ...a.steps].join(" "), lang)} className="btn-ghost min-h-[48px] -ml-3 px-3 text-[14.5px] gap-1.5">
                  <Volume2 size={17} aria-hidden="true" />
                  {a.listen}
                </button>
              </details>
            )}

            {mode === "signup" && nameField}

            {mode !== "recover" && (
              <div className="space-y-1.5">
                <label htmlFor="login-email" className="block text-[15px] font-semibold">{L.emailLabel}</label>
                <input
                  id="login-email"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field w-full !min-h-[56px] !text-[17px] !rounded-2xl"
                />
              </div>
            )}

            {mode !== "forgot" && (
              <div className="space-y-1.5">
                <label htmlFor="login-password" className="block text-[15px] font-semibold">{mode === "recover" ? a.newPassword : L.passwordLabel}</label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={visible ? "text" : "password"}
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                    aria-describedby={mode === "signin" ? undefined : "password-hint"}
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
                {mode !== "signin" && <p id="password-hint" className="text-[14px] text-ink-soft">{a.passwordHint}</p>}
              </div>
            )}

            {alert}
            {offerNew && (
              <button type="button" onClick={() => go("signup")} className="btn-secondary w-full !min-h-[52px] !whitespace-normal">{a.makeOne}</button>
            )}

            <button type="submit" disabled={submitting || !online} className="btn-accent w-full !min-h-[60px] !text-[18px]">
              {submitting ? <Loader2 size={20} className="animate-spin" aria-hidden="true" /> : null}
              {mode === "signup" ? L.signUpBtn : mode === "forgot" ? a.send : mode === "recover" ? a.saveNew : submitting ? L.signingIn : L.signInBtn}
              {!submitting && <ArrowRight size={20} aria-hidden="true" />}
            </button>

            {mode === "signin" && (
              <button type="button" onClick={() => go("forgot")} className="btn-ghost w-full min-h-[48px] justify-center">{a.forgot}</button>
            )}
            {mode === "forgot" && (
              <button type="button" onClick={() => go("signin")} className="btn-ghost w-full min-h-[48px] justify-center">{a.backToSignIn}</button>
            )}
          </form>
        )}

        {mode !== "recover" && (<>
        {cloudReady && !locked && (
          <div className="flex items-center gap-3 text-[14px] text-ink-soft" aria-hidden="true">
            <span className="flex-1 border-t border-line" />
            {c.or}
            <span className="flex-1 border-t border-line" />
          </div>
        )}
        <div className="space-y-2.5 text-center">
          {/* Not on a phone somebody logged out of: it would open their records without the password. */}
          {!(cloudReady && locked) && (<>
          {!cloudReady && nameField}
          <button
            type="button"
            onClick={enterLocalWorkspace}
            className={`${cloudReady && online ? "btn-secondary" : "btn-accent"} w-full !min-h-[60px] !text-[17px]`}
          >
            <Smartphone size={19} className="shrink-0" aria-hidden="true" />
            {c.noAccount}
          </button>
          <p className="text-[14px] leading-relaxed text-ink-soft">{cloudReady ? c.noAccountHint : a.noAccounts}</p>
          </>)}
          <button type="button" onClick={() => router.push("/citizen")} className="btn-ghost w-full min-h-[48px] justify-center !whitespace-normal">
            {guideCopy(lang).enter}
          </button>
        </div>
        </>)}
      </div>
    </main>
    </div>
  );
}
