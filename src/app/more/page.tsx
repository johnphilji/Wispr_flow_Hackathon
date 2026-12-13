/** /more – The few pages that do not fit in the bottom bar: referrals, records, emergency help, backup. */

"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRightLeft,
  BookOpen,
  ChevronRight,
  ShieldCheck,
  Siren,
} from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { getLocaleStrings, useAppLang } from "@/lib/i18n";
import { useLocalData } from "@/lib/localData";
import { getOpenReferrals } from "@/lib/referrals";
import { langPick } from "@/lib/lang";
import { sosCopy } from "@/lib/sosCopy";

const COPY = {
  hi: { sos: "112, लोकेशन SMS, पास का अस्पताल, शब्दों का मतलब", referrals: ["रेफरल", "किसे भेजा, और दिखाया या नहीं"], records: ["विज़िट रिकॉर्ड", "सभी पुरानी विज़िट"], backup: ["बैकअप और ऑफ़लाइन आवाज़", "डेटा सुरक्षित रखें, आवाज़ डाउनलोड करें"] },
  hinglish: { sos: "112, location SMS, paas ka aspatal, shabdon ka matlab", referrals: ["Referral", "Kise bheja, aur dikhaya ya nahi"], records: ["Visit record", "Saari purani visits"], backup: ["Backup aur offline awaaz", "Data surakshit rakhein, awaaz download karein"] },
  en: { sos: "112, location SMS, nearby hospital, what words mean", referrals: ["Referrals", "Who was sent, and were they seen"], records: ["Visit records", "All past visits"], backup: ["Backup and offline voice", "Keep data safe, download the voice"] },
  mr: { sos: "112, लोकेशन SMS, जवळचे रुग्णालय, शब्दांचे अर्थ", referrals: ["संदर्भ", "कोणाला पाठवले, आणि दाखवले का"], records: ["भेटींच्या नोंदी", "सर्व जुन्या भेटी"], backup: ["बॅकअप आणि ऑफलाइन आवाज", "डेटा सुरक्षित ठेवा, आवाज डाउनलोड करा"] },
  kn: { sos: "112, ಸ್ಥಳದ SMS, ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆ, ಪದಗಳ ಅರ್ಥ", referrals: ["ರೆಫರಲ್", "ಯಾರನ್ನು ಕಳುಹಿಸಲಾಗಿದೆ, ತೋರಿಸಿದ್ದಾರೆಯೇ"], records: ["ಭೇಟಿ ದಾಖಲೆಗಳು", "ಎಲ್ಲಾ ಹಿಂದಿನ ಭೇಟಿಗಳು"], backup: ["ಬ್ಯಾಕಪ್ ಮತ್ತು ಆಫ್‌ಲೈನ್ ಧ್ವನಿ", "ಡೇಟಾ ಸುರಕ್ಷಿತವಾಗಿಡಿ, ಧ್ವನಿ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ"] },
};

export default function MoreHubPage() {
  const [lang] = useAppLang();
  const [openReferrals, setOpenReferrals] = useState(0);
  useLocalData(() => setOpenReferrals(getOpenReferrals().length));

  const c = langPick(COPY, lang);
  const sections = [
    { href: "/sos", title: sosCopy(lang).title, sub: c.sos, icon: <Siren size={20} /> },
    { href: "/referrals", title: c.referrals[0], sub: c.referrals[1], badge: openReferrals > 0 ? String(openReferrals) : undefined, icon: <ArrowRightLeft size={20} /> },
    { href: "/registers", title: c.records[0], sub: c.records[1], icon: <BookOpen size={20} /> },
    { href: "/data", title: c.backup[0], sub: c.backup[1], icon: <ShieldCheck size={20} /> },
  ];

  return (
    <AppShell>
      <TopBar title={getLocaleStrings(lang).nav.more} showBack />

      <main className="page-content space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sections.map((s) => (
            <Link key={s.href} href={s.href} style={{ textDecoration: "none" }} className="card card-hover p-4 sm:p-5 flex items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
                {s.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-semibold text-[16px] text-ink min-w-0">{s.title}</h2>
                  {s.badge && <span className="badge badge-grey shrink-0">{s.badge}</span>}
                </div>
                <p className="text-[13px] text-ink-soft mt-1 leading-snug">{s.sub}</p>
              </div>
              <ChevronRight size={17} className="text-ink-faint shrink-0 mt-1" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </main>
    </AppShell>
  );
}
