/**
 * AppShell – clean, human-crafted responsive sidebar (md+) + bottom nav (<md) + TopBar
 * with global language switcher (HI / EN / MR) and mobile-safe widths (no overflow at 320px+).
 */

"use client";

import { sosCopy } from "@/lib/sosCopy";
import { setLocalAccess } from "@/lib/localAccess";
import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRightLeft,
  Bell,
  BookOpen,
  Calendar,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  Globe,
  HeartPulse,
  Home,
  LayoutGrid,
  LogOut,
  NotebookPen,
  Siren,
  Plus,
  Search,
  ShieldCheck,
  Users,
  Volume2,
} from "lucide-react";
import { listFollowUps } from "@/lib/followups";
import { getOpenReferrals } from "@/lib/referrals";
import { listHouseholds } from "@/lib/households";
import { listRecords } from "@/lib/storage";
import { buildDueList, countByBucket } from "@/lib/dueList";
import { formatDisplayDate, todayISO } from "@/lib/dates";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { LANG_OPTIONS } from "@/lib/lang";
import { getLocaleStrings, getTranslations, useAppLang } from "@/lib/i18n";
import { registerServiceWorker, requestPersistentStorage } from "@/lib/pwa";
import { runMigrations } from "@/lib/backup";
import { microphoneInUse } from "@/lib/speech";
import { commonLines } from "@/lib/voice/commonLines";
import { prepareOwnVoice } from "@/lib/voice/ownVoice";
import { ConnectivityBanner } from "@/components/ConnectivityBanner";
import { SyncAttention } from "@/components/SyncStatus";
import { VoiceGuideButton } from "@/components/VoiceGuide";
import { ThemeToggle } from "@/components/ThemeToggle";
import { signOut, useSync } from "@/lib/sync/manager";

let bootstrapped = false;
/** One-time client bootstrap: schema migrations, offline service worker, persistent storage. */
function useAppBootstrap() {
  React.useEffect(() => {
    if (bootstrapped) return;
    bootstrapped = true;
    runMigrations();
    registerServiceWorker();
    void requestPersistentStorage();
  }, []);
  // Its own Indian voice: found on this device, or fetched on Wi-Fi once the page has settled.
  const [lang] = useAppLang();
  React.useEffect(() => {
    const timer = setTimeout(() => void prepareOwnVoice(lang, commonLines(lang), microphoneInUse), 2500);
    return () => clearTimeout(timer);
  }, [lang]);
}

function LogoTile({ size = 32 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/logo-mark.webp" alt="" width={740} height={602} className="shrink-0 object-contain" style={{ width: size * 1.25, height: size }} />
  );
}

function BrandMark() {
  return (
    <div className="flex items-center gap-2 min-w-0">
      <LogoTile size={28} />
      <div className="font-display font-bold uppercase text-[15px] sm:text-[17px] leading-none truncate text-ink tracking-[-0.03em]">ASHA Saathi</div>
    </div>
  );
}

/** Today's due + overdue count, pending follow-ups, and open referrals. */
function useTodayDueCount(pathname: string): { due: number; pending: number; referrals: number } {
  const [counts, setCounts] = React.useState({ due: 0, pending: 0, referrals: 0 });
  React.useEffect(() => {
    seedDemoDataIfNeeded();
    const followUps = listFollowUps();
    const c = countByBucket(
      buildDueList({
        households: listHouseholds(),
        records: listRecords(),
        followUps,
        todayIso: todayISO(),
      })
    );
    setCounts({
      due: c.today + c.overdue,
      pending: followUps.filter((f) => f.status === "pending").length,
      referrals: getOpenReferrals().length,
    });
  }, [pathname]);
  return counts;
}

// ── Sidebar (>= 768px; icon rail 768–1099px) ─────────────────────────────────
export function Sidebar() {
  const pathname = usePathname();
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const { due, pending, referrals } = useTodayDueCount(pathname);
  const [today, setToday] = React.useState("");
  React.useEffect(() => setToday(formatDisplayDate(todayISO())), []);

  const navLabels = getLocaleStrings(lang).nav;

  const navItems = [
    { href: "/dashboard",  label: navLabels.home,       icon: <Home size={18} />,           exact: true },
    { href: "/due",        label: navLabels.tasks,      icon: <ClipboardList size={18} />,  badge: due, alert: true, exact: false },
    { href: "/households", label: navLabels.people,     icon: <Users size={18} />,          exact: false },
    { href: "/visit",      label: navLabels.voice,      icon: <Calendar size={18} />,       exact: false },
    { href: "/programmes", label: navLabels.programmes, icon: <HeartPulse size={18} />,     exact: false },
    { href: "/referrals",  label: navLabels.referrals,  icon: <ArrowRightLeft size={18} />, badge: referrals, alert: false, exact: false },
    { href: "/community",  label: navLabels.community,  icon: <CalendarDays size={18} />,   exact: false },
    { href: "/sos",        label: sosCopy(lang).title,  icon: <Siren size={18} />,          exact: false },
    { href: "/worklog",    label: navLabels.worklog,    icon: <NotebookPen size={18} />,    exact: false },
    { href: "/followups",  label: t.nav.followups,      icon: <CheckSquare size={18} />,    badge: pending, alert: false, exact: false },
    { href: "/registers",  label: navLabels.registers,  icon: <BookOpen size={18} />,       exact: false },
    { href: "/voice-test", label: navLabels.voiceTest,  icon: <Volume2 size={18} />,        exact: false },
    { href: "/data",       label: navLabels.backup,     icon: <ShieldCheck size={18} />,    exact: false },
  ];

  function isActive(href: string, exact?: boolean): boolean {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  }

  return (
    <aside className="sidebar">
      <div className="px-4 h-[60px] flex items-center border-b border-[var(--hairline)]">
        <Link href="/dashboard" style={{ textDecoration: "none" }} className="flex items-center gap-2.5 min-w-0 w-full justify-center min-[1100px]:justify-start">
          <LogoTile />
          <div className="min-w-0 rail-hide">
            <div className="font-display font-bold uppercase text-[17px] leading-none text-ink tracking-[-0.03em] truncate">ASHA Saathi</div>
            <div className="mt-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] leading-tight text-ink-faint truncate">{t.nav.tagline}</div>
          </div>
        </Link>
      </div>

      <div className="px-3 pt-4 pb-2">
        <Link
          href="/visit"
          data-tour="/visit"
          aria-label={t.ops.ui.newVisitShort}
          title={t.ops.ui.newVisitShort}
          className="btn-accent w-full !px-3"
          style={{ textDecoration: "none" }}
        >
          <Plus size={18} strokeWidth={2.4} />
          <span className="rail-hide">{t.ops.ui.newVisitShort}</span>
        </Link>
      </div>

      <nav className="flex-1 py-2" aria-label="Main navigation">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            data-tour={item.href}
            title={item.label}
            aria-label={item.label}
            aria-current={isActive(item.href, item.exact) ? "page" : undefined}
            className={`nav-item ${isActive(item.href, item.exact) ? "active" : ""}`}
          >
            <span className="shrink-0">{item.icon}</span>
            <span className="flex-1 truncate rail-hide">{item.label}</span>
            {item.badge != null && item.badge > 0 && (
              <span className={`nav-badge ${item.alert ? "nav-badge-alert" : ""}`}>{item.badge}</span>
            )}
          </Link>
        ))}
      </nav>

      <div className="mx-3 pt-3 border-t border-[var(--hairline)] flex items-center gap-2.5 justify-center min-[1100px]:justify-between px-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="avatar avatar-sm bg-bg-deep text-ink-soft shrink-0">U</div>
          <div className="min-w-0 rail-hide">
            <p className="text-[13px] font-semibold text-ink truncate">{t.nav.userLabel}</p>
            <p className="text-[11.5px] text-ink-faint truncate">{today}</p>
          </div>
        </div>
        <SidebarLogoutButton />
      </div>
    </aside>
  );
}

// ── Bottom nav (< 768px, hidden on /visit) ────────────────────────────────────
export function BottomNav() {
  const pathname = usePathname();
  const [lang] = useAppLang();
  const t = getTranslations(lang);

  const navLabels = getLocaleStrings(lang).nav;

  if (pathname.startsWith("/visit")) {
    return null;
  }

  const left = [
    { href: "/dashboard",  label: navLabels.home, icon: <Home size={20} />, exact: true },
    { href: "/households", label: navLabels.people, icon: <Users size={20} />, exact: false },
  ];
  const right = [
    { href: "/due",  label: navLabels.tasks, icon: <ClipboardList size={20} />, exact: false },
    { href: "/more", label: navLabels.more, icon: <LayoutGrid size={20} />, exact: false },
  ];

  function isActive(href: string, exact?: boolean): boolean {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  }

  const renderItem = (item: (typeof left)[number]) => (
    <Link
      key={item.href}
      href={item.href}
      data-tour={item.href}
      className={`bottom-nav-item ${isActive(item.href, item.exact) ? "active" : ""}`}
      aria-current={isActive(item.href, item.exact) ? "page" : undefined}
    >
      <span className="bn-icon">{item.icon}</span>
      <span className="truncate max-w-full px-0.5">{item.label}</span>
    </Link>
  );

  return (
    <nav className="bottom-nav" aria-label="Mobile navigation">
      {left.map(renderItem)}
      <Link href="/visit" data-tour="/visit" className="bottom-nav-fab" aria-label={t.ops.ui.newVisitShort}>
        <Plus size={26} strokeWidth={2.2} />
      </Link>
      {right.map(renderItem)}
    </nav>
  );
}

// ── TopBar ────────────────────────────────────────────────────────────────────
interface TopBarProps {
  title?: string;
  showBack?: boolean;
  backHref?: string;
  actions?: React.ReactNode;
  search?: { value: string; onChange: (v: string) => void; placeholder?: string };
}

/** One voice button per screen: these have their own. */
const HAS_OWN_MIC = /^\/(?:visit|due|record)(?:\/|$)/;

export function TopBar({ title, showBack, backHref, actions, search }: TopBarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [lang, setLang] = useAppLang();
  const t = getTranslations(lang);
  const [langOpen, setLangOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const sync = useSync();

  return (
    <header className="top-bar">
      <div className="w-full max-w-[var(--content-max)] mx-auto px-3 sm:px-6 lg:px-9 min-h-[60px] flex items-center gap-1.5 sm:gap-3 min-w-0">
        {(showBack || backHref) && (
          <button
            type="button"
            onClick={() => (backHref ? router.push(backHref) : router.back())}
            className="btn-ghost p-2 -ml-1 shrink-0 min-w-[40px]"
            aria-label="Go back"
          >
            <ArrowLeft size={20} />
          </button>
        )}

        {!title && (
          <div className="md:hidden min-w-0 shrink">
            <Link href="/dashboard" style={{ textDecoration: "none" }}>
              <BrandMark />
            </Link>
          </div>
        )}

        {title && (
          <h1 className="font-semibold tracking-tight text-[16px] sm:text-[18px] truncate min-w-0 text-ink">
            {title}
          </h1>
        )}

        {search && (
          <div className="hidden md:flex flex-1 max-w-md items-center gap-2.5 rounded-full bg-bg-deep border border-line px-4 min-h-[40px] focus-within:border-[var(--accent)] focus-within:bg-surface transition-colors min-w-0">
            <Search size={16} className="text-ink-soft shrink-0" />
            <input
              type="search"
              aria-label={search.placeholder ?? t.nav.searchPlaceholder}
              className="flex-1 min-w-0 bg-transparent border-0 text-[14px] text-ink placeholder:text-ink-faint focus:outline-none"
              placeholder={search.placeholder ?? t.nav.searchPlaceholder}
              value={search.value}
              onChange={(e) => search.onChange(e.target.value)}
            />
          </div>
        )}

        <div className="ml-auto flex items-center gap-1 sm:gap-2 shrink-0">
          {actions}
          {pathname !== "/dashboard" && <VoiceGuideButton quiet={HAS_OWN_MIC.test(pathname ?? "")} />}

          {/* Animated Light / Dark Theme Toggle */}
          <ThemeToggle variant="topbar" />

          {/* Global Language Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((o) => !o)}
              className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12px] font-semibold text-ink hover:bg-bg-deep min-h-[36px]"
              aria-label="Change language"
            >
              <Globe size={14} className="text-ink-soft" />
              <span className="uppercase">{LANG_OPTIONS.find((o) => o.code === lang)?.short ?? lang}</span>
            </button>
            {langOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setLangOpen(false)} />
                <div
                  className="absolute right-0 top-full mt-1.5 bg-surface-raised rounded-2xl shadow-warm border border-line p-1.5 min-w-[215px] z-50"
                >
                  {LANG_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => {
                        setLang(opt.code);
                        setLangOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-[14px] font-medium transition-colors flex items-center justify-between ${
                        lang === opt.code
                          ? "text-ink bg-[var(--mint)] font-semibold"
                          : "text-ink hover:bg-[var(--row-hover)]"
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span className="text-[11px] opacity-70">{lang === opt.code ? "✓" : opt.short}</span>
                    </button>
                  ))}
                  <div className="my-1 border-t border-line" />
                  <Link
                    href="/voice-test"
                    onClick={() => setLangOpen(false)}
                    className="w-full text-left px-3 py-2 rounded-xl text-[13px] font-semibold text-[var(--accent-text)] hover:bg-[var(--row-hover)] flex items-center gap-2"
                    style={{ textDecoration: "none" }}
                  >
                    <Volume2 size={14} />
                    <span>{getLocaleStrings(lang).nav.voiceTest}</span>
                  </Link>
                </div>
              </>
            )}
          </div>

          <Link
            href="/followups"
            aria-label={t.nav.followups}
            className="w-9 h-9 rounded-lg hidden min-[480px]:flex items-center justify-center hover:bg-bg-deep transition-colors text-ink"
          >
            <Bell size={18} />
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((o) => !o)}
              aria-label="User profile menu"
              className="flex items-center gap-2 rounded-full p-1 pr-2 hover:bg-bg-deep transition-colors min-h-[36px]"
            >
              <div className="avatar avatar-sm bg-bg-deep text-ink-soft">
                {(sync.user?.[0] ?? "U").toUpperCase()}
              </div>
              <span className="hidden lg:inline text-[13px] font-medium text-ink">
                {sync.user ?? t.nav.userLabel}
              </span>
            </button>
            {profileOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} />
                <div className="absolute right-0 top-full mt-1.5 bg-surface-raised rounded-2xl shadow-warm border border-line p-2 min-w-[210px] z-50 space-y-1">
                  <div className="px-3 py-1.5 border-b border-line">
                    <p className="text-[12px] font-semibold text-ink truncate">
                      {sync.user ?? t.nav.userLabel}
                    </p>
                    <p className="text-[11px] text-ink-soft">
                      {sync.user ? "Signed in" : "Local workspace"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      setProfileOpen(false);
                      setLocalAccess(false);
                      if (sync.user) await signOut();
                      router.replace("/");
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-[14px] font-semibold text-[var(--red-dk)] hover:bg-[var(--red-soft)] transition-colors flex items-center gap-2 min-h-[40px]"
                  >
                    <LogOut size={15} />
                    <span>Log out</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Search Row (< md) when search is enabled */}
      {search && (
        <div className="md:hidden px-3 pb-2.5 w-full">
          <div className="flex items-center gap-2.5 rounded-full bg-bg-deep border border-line px-4 min-h-[44px] focus-within:border-[var(--accent)] focus-within:bg-surface transition-colors w-full">
            <Search size={16} className="text-ink-soft shrink-0" />
            <input
              type="search"
              aria-label={search.placeholder ?? t.nav.searchPlaceholder}
              className="flex-1 min-w-0 bg-transparent border-0 text-[15px] text-ink placeholder:text-ink-faint focus:outline-none"
              placeholder={search.placeholder ?? t.nav.searchPlaceholder}
              value={search.value}
              onChange={(e) => search.onChange(e.target.value)}
            />
          </div>
        </div>
      )}
    </header>
  );
}

function SidebarLogoutButton() {
  const router = useRouter();
  const sync = useSync();
  if (!sync.configured || !sync.user) return null;

  return (
    <button
      type="button"
      onClick={async () => {
        setLocalAccess(false);
        await signOut();
        router.replace("/");
      }}
      title="Log out"
      aria-label="Log out"
      className="btn-ghost p-2 text-ink-soft hover:text-ink shrink-0 min-h-[36px] min-w-[36px]"
    >
      <LogOut size={16} />
    </button>
  );
}

// ── Main AppShell wrapper ─────────────────────────────────────────────────────
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hideBottomNav = pathname.startsWith("/visit");
  useAppBootstrap();

  return (
    <div className="app-layout">
      <Sidebar />
      <div
        className={`main-with-sidebar flex flex-col min-h-dvh ${
          hideBottomNav ? "" : "has-bottom-nav"
        }`}
      >
        <ConnectivityBanner />
        <SyncAttention />
        {children}
      </div>
      <BottomNav />
    </div>
  );
}
