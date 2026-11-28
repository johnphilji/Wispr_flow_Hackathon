/**
 * AppHeader – shared top navigation bar.
 * Shows a back arrow and/or home link depending on context.
 */

import React from "react";
import Link from "next/link";

interface AppHeaderProps {
  /** Page title shown in the centre */
  title?: string;
  /** If true, shows a back-arrow button (browser history). Default false. */
  showBack?: boolean;
  /** If true, shows a home icon link. Default true. */
  showHome?: boolean;
}

export function AppHeader({
  title = "ASHA Voice Register",
  showBack = false,
  showHome = true,
}: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-20 bg-teal-700 text-white shadow-sm">
      <div className="flex items-center gap-3 px-4 py-3 max-w-2xl mx-auto min-h-[56px]">
        {/* Back button */}
        {showBack && (
          <BackButton />
        )}

        {/* Title */}
        <h1 className="flex-1 text-[18px] font-bold leading-tight truncate">
          {title}
        </h1>

        {/* Home link */}
        {showHome && (
          <Link
            href="/"
            aria-label="Home"
            className="flex items-center justify-center rounded-xl min-w-[56px] min-h-[56px] hover:bg-teal-800 transition-colors focus-visible:outline focus-visible:outline-4 focus-visible:outline-white"
          >
            <HomeIcon />
          </Link>
        )}
      </div>
    </header>
  );
}

/** Client-only back button (uses window.history). */
function BackButton() {
  return (
    <button
      type="button"
      onClick={() => window.history.back()}
      aria-label="Go back"
      className="flex items-center justify-center rounded-xl min-w-[56px] min-h-[56px] hover:bg-teal-800 transition-colors focus-visible:outline focus-visible:outline-4 focus-visible:outline-white shrink-0"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        width={22}
        height={22}
        aria-hidden="true"
      >
        <path d="M19 12H5M12 5l-7 7 7 7" />
      </svg>
    </button>
  );
}

function HomeIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      width={22}
      height={22}
      aria-hidden="true"
    >
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  );
}

