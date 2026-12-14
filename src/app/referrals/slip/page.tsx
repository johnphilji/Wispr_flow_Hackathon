/** /referrals/slip?id=… – One referral slip, ready to print or share. Works offline for every id. */

"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AppShell, TopBar } from "@/components/AppShell";
import { ReferralSlip, SlipActions } from "@/components/ReferralSlip";
import { safetyCopy } from "@/lib/clinical/copy";
import { getHousehold } from "@/lib/households";
import { useAppLang } from "@/lib/i18n";
import { ui } from "@/lib/uiWords";
import { useLocalData } from "@/lib/localData";
import { listReferrals } from "@/lib/referrals";
import type { HouseholdProfile, ReferralRecord } from "@/lib/types";

function SlipInner() {
  const id = useSearchParams().get("id") ?? "";
  const [lang] = useAppLang();
  const c = safetyCopy(lang);
  const [found, setFound] = useState<{ referral: ReferralRecord | null; household: HouseholdProfile | null } | null>(null);
  useLocalData(() => {
    const referral = listReferrals().find((r) => r.id === id) ?? null;
    setFound({ referral, household: referral ? getHousehold(referral.household_id) : null });
  });

  return (
    <AppShell>
      <TopBar title={c.slipTitle} showBack />
      <main className="page-content space-y-4 max-w-xl mx-auto">
        {found && !found.referral && (
          <div className="card p-6 space-y-3 text-center">
            <p className="text-[15px] text-ink">{c.notFound}</p>
            <Link href="/referrals" className="btn-secondary" style={{ textDecoration: "none" }}>{ui(lang, "Referrals")}</Link>
          </div>
        )}
        {found?.referral && (
          <>
            <ReferralSlip referral={found.referral} household={found.household} />
            <SlipActions referral={found.referral} household={found.household} onPrint={() => window.print()} />
          </>
        )}
      </main>
    </AppShell>
  );
}

export default function ReferralSlipPage() {
  return (
    <Suspense fallback={null}>
      <SlipInner />
    </Suspense>
  );
}
