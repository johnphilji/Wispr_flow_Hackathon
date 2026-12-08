/**
 * AppShell – clean, human-crafted responsive sidebar (md+) + bottom nav (<md) + TopBar
 * with global language switcher (HI / EN / MR) and mobile-safe widths (no overflow at 320px+).
 */

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Calendar,
  CheckSquare,
  ClipboardList,
  Globe,
  Home,
  Mic,
  Plus,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { listFollowUps } from "@/lib/followups";
import { listHouseholds } from "@/lib/households";
import { listRecords } from "@/lib/storage";
import { buildDueList, countByBucket } from "@/lib/dueList";
import { formatDisplayDate, todayISO } from "@/lib/dates";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";
import { LANG_OPTIONS } from "@/lib/lang";
import { getTranslations, useAppLang } from "@/lib/i18n";
import { registerServiceWorker, requestPersistentStorage } from "@/lib/pwa";
import { runMigrations } from "@/lib/backup";
import { ConnectivityBanner } from "@/components/ConnectivityBanner";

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
}

function BrandMark({ tagline }: { tagline?: string }) {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div
        aria-hidden="true"
        className="w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0 shadow-[0_6px_14px_-6px_rgba(13,62,56,0.8)]"
        style={{ background: "linear-gradient(150deg, #1A7A6E 0%, #0D3E38 100%)" }}
      >
        <Mic size={18} strokeWidth={2.2} />
      </div>
      <div className="min-w-0">
        <div className="font-extrabold text-[15px] leading-tight truncate text-[#10231F] tracking-tight">
          ASHA Saathi
        </div>
        {tagline && (
          <div className="hidden sm:block text-[11px] leading-tight truncate text-[#71817B]">
            {tagline}
          </div>
        )}
      </div>
    </div>
  );
}

/** Today's due + overdue count, recomputed on navigation. */
function useTodayDueCount(pathname: string): { due: number; pending: number } {
  const [counts, setCounts] = React.useState({ due: 0, pending: 0 });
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
    });
  }, [pathname]);
  return counts;
}

// ── Sidebar (>= 768px; icon rail 768–1099px) ─────────────────────────────────
export function Sidebar() {
  const pathname = usePathname();
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const { due, pending } = useTodayDueCount(pathname);
  const [today, setToday] = React.useState("");
  React.useEffect(() => setToday(formatDisplayDate(todayISO())), []);

  const navItems = [
    { href: "/",           label: t.nav.home,       icon: <Home size={19} />,          exact: true },
    { href: "/due",        label: t.ops.navDueList, icon: <ClipboardList size={19} />, badge: due, exact: false },
    { href: "/households", label: t.nav.households, icon: <Users size={19} />,         exact: false },
    { href: "/visit",      label: t.nav.visits,     icon: <Calendar size={19} />,      exact: false },
    { href: "/followups",  label: t.nav.followups,  icon: <CheckSquare size={19} />,   badge: pending, exact: false },
    { href: "/registers",  label: t.nav.register,   icon: <BookOpen size={19} />,      exact: false },
    { href: "/data",       label: t.ops.navData,    icon: <ShieldCheck size={19} />,   exact: false },
  ];

  function isActive(href: string, exact?: boolean): boolean {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  }

  return (
    <aside className="sidebar">
      <div className="px-5 pt-6 pb-5">
        <Link href="/" style={{ textDecoration: "none" }} className="flex items-center gap-3 min-w-0 justify-center min-[1100px]:justify-start">
          <div
            aria-hidden="true"
            className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 text-[#3B2300]"
            style={{ background: "linear-gradient(150deg, #F9C56A 0%, #EC8F2C 100%)", boxShadow: "0 10px 22px -8px rgba(236,143,44,0.8)" }}
          >
            <Mic size={19} strokeWidth={2.3} />
          </div>
          <div className="min-w-0 rail-hide">
            <div className="font-extrabold text-[17px] leading-tight text-white tracking-tight truncate">
              ASHA Saathi
            </div>
            <div className="text-[11.5px] leading-tight text-white/60 truncate">{t.nav.tagline}</div>
          </div>
        </Link>
      </div>

      <div className="px-3.5 pb-3">
        <Link
          href="/visit"
          aria-label={t.ops.ui.newVisitShort}
          title={t.ops.ui.newVisitShort}
          className="btn-accent w-full"
          style={{ textDecoration: "none" }}
        >
          <Plus size={18} strokeWidth={2.6} />
          <span className="rail-hide">{t.ops.ui.newVisitShort}</span>
        </Link>
      </div>

      <nav className="flex-1 py-2" aria-label="Main navigation">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            title={item.label}
            aria-label={item.label}
            className={`nav-item ${isActive(item.href, item.exact) ? "active" : ""}`}
          >
            <span className="shrink-0">{item.icon}</span>
            <span className="flex-1 truncate rail-hide">{item.label}</span>
            {item.badge != null && item.badge > 0 && <span className="nav-badge">{item.badge}</span>}
          </Link>
        ))}
      </nav>

      {/* Today card */}
      <div className="mx-3.5 mt-4 rail-hide">
        <Link
          href="/due"
          style={{ textDecoration: "none" }}
          className="block rounded-2xl p-4 border border-white/10 bg-white/[0.06] hover:bg-white/[0.1] transition-colors"
        >
          <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#F9C56A]">
            {t.ops.ui.todayLabel} · {today}
          </div>
          <div className="mt-1.5 text-[22px] font-extrabold leading-none text-white">{due}</div>
          <div className="text-[12.5px] text-white/70 mt-1">{t.ops.due.dashboardCta} →</div>
        </Link>
      </div>

      <div className="mx-3.5 mt-4 pt-4 border-t border-white/10 flex items-center gap-2.5 justify-center min-[1100px]:justify-start px-1">
        <div className="avatar avatar-sm font-bold text-[#0D3E38] bg-[#D4F4ED] shrink-0">U</div>
        <div className="min-w-0 rail-hide">
          <p className="text-[13px] font-semibold text-white truncate">{t.nav.userLabel}</p>
          <p className="text-[11px] text-white/55 truncate">{t.disclaimerBold}</p>
        </div>
      </div>
    </aside>
  );
}

// ── Bottom nav (< 768px, hidden on /visit) ────────────────────────────────────
export function BottomNav() {
  const pathname = usePathname();
  const [lang] = useAppLang();
  const t = getTranslations(lang);

  if (pathname.startsWith("/visit")) {
    return null;
  }

  const left = [
    { href: "/",    label: t.nav.home,       icon: <Home size={20} />,          exact: true },
    { href: "/due", label: t.ops.navDueList, icon: <ClipboardList size={20} />, exact: false },
  ];
  const right = [
    { href: "/households", label: t.nav.households, icon: <Users size={20} />,    exact: false },
    { href: "/registers",  label: t.nav.register,   icon: <BookOpen size={20} />, exact: false },
  ];

  function isActive(href: string, exact?: boolean): boolean {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  }

  const renderItem = (item: (typeof left)[number]) => (
    <Link
      key={item.href}
      href={item.href}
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
      <Link href="/visit" className="bottom-nav-fab" aria-label={t.ops.ui.newVisitShort}>
        <Mic size={24} strokeWidth={2.3} />
      </Link>
      {right.map(renderItem)}
    </nav>
  );
}

// ── TopBar ────────────────────────────────────────────────────────────────────
interface TopBarProps {
  title?: string;
  showBack?: boolean;
  actions?: React.ReactNode;
  search?: { value: string; onChange: (v: string) => void; placeholder?: string };
}

export function TopBar({ title, showBack, actions, search }: TopBarProps) {
  const router = useRouter();
  const [lang, setLang] = useAppLang();
  const t = getTranslations(lang);
  const [langOpen, setLangOpen] = useState(false);

  return (
    <header className="top-bar">
      <div className="w-full max-w-[var(--content-max)] mx-auto px-3.5 sm:px-6 lg:px-9 min-h-[64px] flex items-center gap-2 sm:gap-3 min-w-0">
        {showBack && (
          <button
            type="button"
            onClick={() => router.back()}
            className="btn-ghost p-2 -ml-1 shrink-0 min-w-[40px]"
            aria-label="Go back"
          >
            <ArrowLeft size={20} />
          </button>
        )}

        {!title && (
          <div className="md:hidden min-w-0 shrink">
            <Link href="/" style={{ textDecoration: "none" }}>
              <BrandMark />
            </Link>
          </div>
        )}

        {title && (
          <h1 className="font-extrabold tracking-tight text-[16px] sm:text-[19px] truncate min-w-0 text-[#10231F]">
            {title}
          </h1>
        )}

        {search && (
          <div className="hidden md:flex flex-1 max-w-md items-center gap-2.5 rounded-full bg-white/80 border border-[rgba(16,35,31,0.10)] shadow-[0_1px_2px_rgba(16,35,31,0.05)] px-4 min-h-[42px] focus-within:border-[#269B83] focus-within:bg-white transition-colors min-w-0">
            <Search size={16} className="text-[#71817B] shrink-0" />
            <input
              type="search"
              aria-label={search.placeholder ?? t.nav.searchPlaceholder}
              className="flex-1 min-w-0 bg-transparent border-0 text-[14px] text-[#243431] placeholder:text-[#71817B] focus:outline-none"
              placeholder={search.placeholder ?? t.nav.searchPlaceholder}
              value={search.value}
              onChange={(e) => search.onChange(e.target.value)}
            />
          </div>
        )}

        <div className="ml-auto flex items-center gap-1 sm:gap-2 shrink-0">
          {actions}

          {/* Global Language Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((o) => !o)}
              className="inline-flex items-center gap-1 rounded-full border border-[#DDD7C9] bg-white px-2.5 py-1.5 text-[12px] font-bold text-[#243431] hover:bg-[#F5F3EA] min-h-[36px]"
              aria-label="Change language"
            >
              <Globe size={14} className="text-[#176B62]" />
              <span className="uppercase">{lang}</span>
            </button>
            {langOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setLangOpen(false)} />
                <div
                  className="absolute right-0 top-full mt-1.5 bg-white rounded-xl shadow-card border p-1.5 min-w-[180px] z-50"
                  style={{ borderColor: "var(--border)" }}
                >
                  {LANG_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => {
                        setLang(opt.code);
                        setLangOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-[14px] font-medium transition-colors flex items-center justify-between ${
                        lang === opt.code
                          ? "text-[#176B62] bg-[#EAF9F5] font-semibold"
                          : "text-[#243431] hover:bg-[#F5F3EA]"
                      }`}
                    >
                      <span>{opt.label}</span>
                      {lang === opt.code && <span>✓</span>}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <Link
            href="/followups"
            aria-label={t.nav.followups}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 transition-colors text-[#243431]"
          >
            <Bell size={18} />
          </Link>

          <div className="flex items-center gap-2">
            <div className="avatar avatar-sm font-bold text-white" style={{ background: "linear-gradient(150deg, #1A7A6E, #0D3E38)" }}>
              U
            </div>
            <span className="hidden lg:inline text-[13px] font-medium text-[#243431]">
              {t.nav.userLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Mobile Search Row (< md) when search is enabled */}
      {search && (
        <div className="md:hidden px-3 pb-2.5 w-full">
          <div className="flex items-center gap-2.5 rounded-full bg-white/85 border border-[rgba(16,35,31,0.10)] px-4 min-h-[44px] focus-within:border-[#269B83] focus-within:bg-white transition-colors w-full">
            <Search size={16} className="text-[#71817B] shrink-0" />
            <input
              type="search"
              aria-label={search.placeholder ?? t.nav.searchPlaceholder}
              className="flex-1 min-w-0 bg-transparent border-0 text-[15px] text-[#243431] placeholder:text-[#71817B] focus:outline-none"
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
        {children}
      </div>
      <BottomNav />
    </div>
  );
}
