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
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { listFollowUps } from "@/lib/followups";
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
        className="w-9 h-9 rounded-xl bg-[#176B62] text-white flex items-center justify-center shrink-0"
      >
        <Mic size={18} strokeWidth={2.2} />
      </div>
      <div className="min-w-0">
        <div className="font-bold text-[15px] leading-tight truncate text-[#243431]">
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

// ── Sidebar (>= 768px) ────────────────────────────────────────────────────────
export function Sidebar() {
  const pathname = usePathname();
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const [pendingCount, setPendingCount] = React.useState(0);

  React.useEffect(() => {
    seedDemoDataIfNeeded();
    const all = listFollowUps();
    setPendingCount(all.filter((f) => f.status === "pending").length);
  }, [pathname]);

  const navItems = [
    { href: "/",           label: t.nav.home,       icon: <Home size={19} />,          exact: true },
    { href: "/due",        label: t.ops.navDueList, icon: <ClipboardList size={19} />, exact: false },
    { href: "/households", label: t.nav.households, icon: <Users size={19} />,         exact: false },
    { href: "/visit",      label: t.nav.visits,     icon: <Calendar size={19} />,      exact: false },
    { href: "/followups",  label: t.nav.followups,  icon: <CheckSquare size={19} />,   badge: pendingCount, exact: false },
    { href: "/registers",  label: t.nav.register,   icon: <BookOpen size={19} />,      exact: false },
    { href: "/data",       label: t.ops.navData,    icon: <ShieldCheck size={19} />,   exact: false },
  ];

  function isActive(href: string, exact?: boolean): boolean {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  }

  return (
    <aside className="sidebar">
      <div className="px-5 pt-5 pb-4 border-b border-[#E5DFD3]">
        <Link href="/" style={{ textDecoration: "none" }}>
          <BrandMark tagline={t.nav.tagline} />
        </Link>
      </div>

      <nav className="flex-1 py-3" aria-label="Main navigation">
        {navItems.map((item) => (
          <Link
            key={item.href + item.label}
            href={item.href}
            className={`nav-item ${isActive(item.href, item.exact) ? "active" : ""}`}
          >
            <span className="shrink-0">{item.icon}</span>
            <span className="flex-1 truncate">{item.label}</span>
            {item.badge != null && item.badge > 0 && (
              <span
                className="ml-auto text-[11px] font-bold px-2 py-0.5 rounded-full"
                style={{ background: "#E99A54", color: "#fff", minWidth: 22, textAlign: "center" }}
              >
                {item.badge}
              </span>
            )}
          </Link>
        ))}
      </nav>

      {/* Subtle worker card & prototype note */}
      <div className="mx-3 mt-auto pt-3 border-t border-[#E5DFD3] space-y-2.5 px-2">
        <div className="flex items-center gap-2.5">
          <div className="avatar avatar-sm font-bold text-white bg-[#243431] shrink-0">
            U
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-[#243431] truncate">
              {t.nav.userLabel}
            </p>
            <p className="text-[11px] text-[#71817B] truncate">
              {t.disclaimerBold}
            </p>
          </div>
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

  const items = [
    { href: "/",           label: t.nav.home,       icon: <Home size={20} />,          exact: true },
    { href: "/due",        label: t.ops.navDueList, icon: <ClipboardList size={20} />, exact: false },
    { href: "/visit",      label: t.nav.visits,     icon: <Calendar size={20} />,      exact: false },
    { href: "/households", label: t.nav.households, icon: <Users size={20} />,         exact: false },
    { href: "/registers",  label: t.nav.register,   icon: <BookOpen size={20} />,      exact: false },
  ];

  function isActive(href: string, exact?: boolean): boolean {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  }

  return (
    <nav className="bottom-nav" aria-label="Mobile navigation">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`bottom-nav-item min-w-0 ${isActive(item.href, item.exact) ? "active" : ""}`}
        >
          <span>{item.icon}</span>
          <span className="truncate max-w-full px-1">{item.label}</span>
        </Link>
      ))}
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
      <div className="w-full max-w-[1120px] mx-auto px-3 sm:px-6 min-h-[60px] flex items-center gap-2 sm:gap-3 min-w-0">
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
          <h1 className="font-bold text-[16px] sm:text-[18px] truncate min-w-0 text-[#243431]">
            {title}
          </h1>
        )}

        {search && (
          <div className="hidden md:flex flex-1 max-w-sm items-center gap-2.5 rounded-full bg-[#F2EFE7] border border-[#E4DFD4] px-3.5 min-h-[40px] focus-within:border-[#269B83] focus-within:bg-white transition-colors min-w-0">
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
            <div className="avatar avatar-sm font-bold text-white bg-[#243431]">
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
          <div className="flex items-center gap-2.5 rounded-full bg-[#F2EFE7] border border-[#E4DFD4] px-3.5 min-h-[42px] focus-within:border-[#269B83] focus-within:bg-white transition-colors w-full">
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
