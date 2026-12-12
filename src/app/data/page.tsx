/**
 * /data – Backup & restore, plus privacy and delete-all, in one place.
 */

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AppShell, TopBar } from "@/components/AppShell";
import { BackupPanel } from "@/components/BackupPanel";
import { CloudSyncPanel } from "@/components/CloudSyncPanel";
import { OfflineVoicePanel } from "@/components/OfflineVoicePanel";
import { PrivacySheet } from "@/components/PrivacySheet";
import { getTranslations, useAppLang } from "@/lib/i18n";

export default function DataPage() {
  const [lang] = useAppLang();
  const t = getTranslations(lang);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  return (
    <AppShell>
      <TopBar title={t.ops.backup.title} />
      <main className="page-content space-y-5">
        <div className="space-y-1">
          <p className="label-caps">{t.ops.navData}</p>
          <h1 className="page-title">{t.ops.backup.title}</h1>
        </div>
        <CloudSyncPanel />
        <OfflineVoicePanel />
        <BackupPanel />
        <div className="text-center flex flex-wrap justify-center gap-x-2">
          <Link
            href="/stress-test"
            className="inline-flex items-center justify-center min-h-[44px] px-4 text-[13px] font-semibold underline text-ink hover:opacity-80"
          >
            {t.finale.stress.link}
          </Link>
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="inline-flex items-center justify-center min-h-[44px] px-4 text-[13px] font-semibold underline text-ink hover:opacity-80"
          >
            {t.dashboard.privacyDeleteBtn}
          </button>
        </div>
      </main>
      <PrivacySheet open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </AppShell>
  );
}
