/**
 * AppShell – responsive sidebar (desktop) + bottom nav (mobile) layout wrapper.
 * Matches the warm nature-inspired ASHA Saathi design.
 */

"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { listFollowUps } from "@/lib/followups";
import { seedDemoDataIfNeeded } from "@/lib/demo-seed";

function HomeIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  );
}
function HouseholdsIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  );
}
function VisitsIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/>
      <line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  );
}
function FollowUpsIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 11 12 14 22 4"/>
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
    </svg>
  );
}
function RegisterIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
    </svg>
  );
}
function BellIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
        <circle cx="18" cy="18" r="18" fill="#E8F6F0"/>
        <circle cx="18" cy="11" r="4" fill="#E99A54"/>
        <path d="M7 22c3-4 7-5 11-5s8 1 11 5c-2.5 5-6.5 8-11 8s-8.5-3-11-8Z" fill="#176B62"/>
        <path d="M11 21c2.5-3 5-4 7-4s4.5 1 7 4c-1.5 3.5-4 6-7 6s-5.5-2.5-7-6Z" fill="#269B83"/>
      </svg>
      <div>
        <div className="font-bold text-[17px] leading-tight" style={{ color: "#176B62" }}>ASHA Saathi</div>
        <div className="text-[10px] leading-tight" style={{ color: "var(--text-secondary)" }}>Your Voice-First Field Companion</div>
      </div>
    </div>
  );
}

function SidebarWorkerIllustration() {
  return (
    <svg viewBox="0 0 240 155" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto block" aria-hidden="true">
      {/* Warm cream/sand hills */}
      <path d="M0 115 Q70 85 150 108 T240 96 L240 155 L0 155 Z" fill="#EFE8D8"/>
      <path d="M0 130 Q90 110 180 128 T240 120 L240 155 L0 155 Z" fill="#E6DEC8"/>
      {/* Small village hut in background */}
      <rect x="172" y="88" width="26" height="20" rx="1" fill="#E5CBB0"/>
      <polygon points="168,88 202,88 185,74" fill="#C49A76"/>
      <rect x="181" y="96" width="8" height="12" rx="1" fill="#8C6A4E"/>
      {/* Tree */}
      <rect x="210" y="92" width="3" height="16" fill="#9A836B"/>
      <circle cx="211.5" cy="86" r="9" fill="#98C1A9"/>
      {/* ASHA Worker figure */}
      {/* Hair bun & head */}
      <circle cx="88" cy="46" r="10" fill="#2B2730"/>
      <circle cx="101" cy="44" r="13" fill="#D59A73"/>
      <path d="M90 40c2-7 10-10 17-7 4 2 6 5 6 9-4-2-10-3-16-2-3 0-5 1-7 0Z" fill="#2B2730"/>
      {/* Purple vest/sari & torso */}
      <path d="M78 72c2-11 10-16 22-16 11 0 18 6 20 17l5 45H73l5-46Z" fill="#7D5BA6"/>
      <path d="M98 56c6 0 12 4 15 12l-10 22-10-18 5-16Z" fill="#9674BE"/>
      {/* Arm holding phone */}
      <path d="M107 69l24 14-5 8-22-11 3-11Z" fill="#D59A73"/>
      {/* Phone */}
      <rect x="128" y="68" width="10" height="18" rx="2.5" transform="rotate(14 128 68)" fill="#243431"/>
      <rect x="130" y="70" width="6" height="13" rx="1" transform="rotate(14 130 70)" fill="#5ECFB7"/>
      {/* ASHA label on vest */}
      <rect x="78" y="88" width="24" height="10" rx="3" fill="rgba(255,255,255,0.22)"/>
      <text x="90" y="95.5" textAnchor="middle" fill="#FFF" fontSize="6.5" fontWeight="700" fontFamily="sans-serif">ASHA</text>
    </svg>
  );
}

// ── Sidebar ───────────────────────────────────────────────────────────────────
export function Sidebar() {
  const pathname = usePathname();
  const [pendingCount, setPendingCount] = React.useState(0);

  React.useEffect(() => {
    seedDemoDataIfNeeded();
    const all = listFollowUps();
    setPendingCount(all.filter((f) => f.status === "pending").length);
  }, [pathname]);

  const navItems = [
    { href: "/",           label: "Home",        icon: <HomeIcon />,       exact: true },
    { href: "/households", label: "Households",  icon: <HouseholdsIcon />, exact: false },
    { href: "/visit",      label: "Visits",      icon: <VisitsIcon />,     exact: false },
    { href: "/followups",  label: "Follow-ups",  icon: <FollowUpsIcon />,  badge: pendingCount, exact: false },
    { href: "/registers",  label: "Register",    icon: <RegisterIcon />,   exact: false },
  ];

  function isActive(href: string, exact?: boolean): boolean {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  }

  return (
    <aside className="sidebar">
      <div className="px-5 pt-5 pb-4">
        <Link href="/" style={{ textDecoration: "none" }}>
          <Logo />
        </Link>
      </div>

      <nav className="flex-1 py-2" aria-label="Main navigation">
        {navItems.map((item) => (
          <Link
            key={item.href + item.label}
            href={item.href}
            className={`nav-item ${isActive(item.href, item.exact) ? "active" : ""}`}
          >
            <span className="shrink-0">{item.icon}</span>
            <span className="flex-1">{item.label}</span>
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

      {/* Bottom ASHA worker illustration */}
      <div className="mt-auto pointer-events-none select-none overflow-hidden">
        <SidebarWorkerIllustration />
      </div>
    </aside>
  );
}

// ── Bottom nav (mobile) ───────────────────────────────────────────────────────
export function BottomNav() {
  const pathname = usePathname();

  // Hide bottom nav on /visit to free the thumb zone and keyboard space
  if (pathname.startsWith("/visit")) {
    return null;
  }

  const items = [
    { href: "/",           label: "Home",       icon: <HomeIcon size={20} />,       exact: true },
    { href: "/households", label: "Households", icon: <HouseholdsIcon size={20} />, exact: false },
    { href: "/visit",      label: "Visits",     icon: <VisitsIcon size={20} />,     exact: false },
    { href: "/registers",  label: "Register",   icon: <RegisterIcon size={20} />,   exact: false },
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
          className={`bottom-nav-item ${isActive(item.href, item.exact) ? "active" : ""}`}
        >
          <span>{item.icon}</span>
          <span>{item.label}</span>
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
  return (
    <header className="top-bar">
      <div className="flex items-center gap-3 px-4 md:px-6 h-full max-w-7xl mx-auto">
        {showBack && (
          <button
            onClick={() => router.back()}
            className="btn-ghost p-2 -ml-2"
            aria-label="Go back"
          >
            <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 5l-7 7 7 7" />
            </svg>
          </button>
        )}

        {/* Mobile logo on root / when no title */}
        {!title && (
          <div className="md:hidden shrink-0">
            <Link href="/" style={{ textDecoration: "none" }}>
              <Logo />
            </Link>
          </div>
        )}

        {title && (
          <h1 className="font-bold text-[18px] truncate" style={{ color: "var(--text-primary)" }}>{title}</h1>
        )}

        {search && (
          <div className="hidden sm:block flex-1 max-w-md relative">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: "var(--text-muted)" }}>
              <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
            </div>
            <input
              className="input-field pl-10 py-2 text-[14px] rounded-full"
              style={{ background: "#F3F4F1", borderColor: "transparent", minHeight: 40 }}
              placeholder={search.placeholder ?? "Search household or member..."}
              value={search.value}
              onChange={(e) => search.onChange(e.target.value)}
            />
          </div>
        )}

        <div className="ml-auto flex items-center gap-2.5">
          {actions}
          <Link
            href="/followups"
            aria-label="Pending follow-ups"
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 transition-colors"
            style={{ color: "var(--text-primary)" }}
          >
            <BellIcon size={19} />
          </Link>
          <div className="flex items-center gap-2">
            <div className="avatar avatar-sm font-bold text-white" style={{ background: "#3B3969" }}>
              U
            </div>
            <span className="hidden md:inline text-[14px] font-medium" style={{ color: "var(--text-primary)" }}>
              ASHA User
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}

// ── Main AppShell wrapper ─────────────────────────────────────────────────────
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hideBottomNav = pathname.startsWith("/visit");

  return (
    <div className="app-layout">
      <Sidebar />
      <div
        className={`main-with-sidebar flex flex-col min-h-dvh ${
          hideBottomNav ? "" : "has-bottom-nav"
        }`}
      >
        {children}
      </div>
      <BottomNav />
    </div>
  );
}
