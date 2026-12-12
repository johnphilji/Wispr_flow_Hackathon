"use client";

import React, { useEffect, useRef } from "react";

interface SplashScreenProps {
  onComplete: () => void;
  durationMs?: number;
}

export function SplashScreen({ onComplete, durationMs = 2200 }: SplashScreenProps) {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const timer = window.setTimeout(
      () => {
        try {
          sessionStorage.setItem("asha.splash.shown", "1");
        } catch {
          // ignore
        }
        onCompleteRef.current();
      },
      reduced ? 300 : durationMs
    );

    return () => window.clearTimeout(timer);
  }, [durationMs]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FAFAF7] px-6 text-center select-none overflow-hidden"
      role="status"
      aria-label="Loading ASHA Saathi"
    >
      {/* Subtle mint-green animated glow */}
      <div
        aria-hidden="true"
        className="splash-animate-glow pointer-events-none absolute h-72 w-72 rounded-full bg-[#8AF0A7]/35 blur-3xl"
      />

      <div className="relative z-10 flex flex-col items-center max-w-xs">
        <div className="splash-animate-logo mb-5 rounded-[28px] bg-white p-3 shadow-md border border-[#E8E7E1]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="ASHA Saathi logo"
            width={112}
            height={112}
            className="h-24 w-24 sm:h-28 sm:w-28 object-contain"
          />
        </div>

        <h1 className="splash-animate-title font-display text-[30px] sm:text-[34px] font-bold tracking-[-0.03em] text-[#101010]">
          ASHA Saathi
        </h1>

        <p className="splash-animate-tag mt-2 text-[15px] font-medium text-[#176B62]">
          Your Community Health Companion
        </p>
      </div>
    </div>
  );
}
