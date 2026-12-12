/**
 * /more – Mobile-first Companion Hub giving 1-tap access to all ASHA work programmes,
 * universal referrals, community activities (VHSND/VHSNC/MAS/JAS), diary/entitlements,
 * follow-ups, registers, and offline backup & cloud sync.
 */

"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRightLeft,
  BookOpen,
  CalendarDays,
  CheckSquare,
  ChevronRight,
  ClipboardList,
  HeartPulse,
  Mic,
  NotebookPen,
  ShieldCheck,
  Volume2,
} from "lucide-react";
import { AppShell, TopBar } from "@/components/AppShell";
import { openGuide } from "@/lib/guide/bus";
import { getLocaleStrings, useAppLang } from "@/lib/i18n";
import { useLocalData } from "@/lib/localData";
import { listActivities } from "@/lib/activities";
import { getOpenReferrals } from "@/lib/referrals";
import { listCommunityEvents } from "@/lib/community";
import { listWorkEntries } from "@/lib/worklog";

export default function MoreHubPage() {
  const [lang] = useAppLang();
  const [counts, setCounts] = useState({
    activities: 0,
    referrals: 0,
    community: 0,
    worklog: 0,
  });

  useLocalData(() => {
    setCounts({
      activities: listActivities().length,
      referrals: getOpenReferrals().length,
      community: listCommunityEvents().length,
      worklog: listWorkEntries().length,
    });
  });

  const sections = [
    {
      href: "/programmes",
      title: lang === "en" ? "Health Programmes & CBAC" : lang === "mr" ? "आरोग्य कार्यक्रम व CBAC" : "Swasthya Programmes & CBAC",
      sub: lang === "en"
        ? "Maternal, HBNC/HBYC, Immunisation, Family Planning, NCD/CBAC, TB/Malaria/Leprosy, RKSK, Nutrition"
        : lang === "mr"
        ? "मातृ, HBNC/HBYC, लसीकरण, कुटुंब नियोजन, CBAC/NCD, TB/मलेरिया, किशोर व पोषण"
        : "Matri, HBNC/HBYC, Teeka, Parivar Niyojan, CBAC/NCD, TB/Malaria/Leprosy, Kishor, Poshan",
      badge: `${counts.activities}`,
      icon: <HeartPulse size={20} />,
    },
    {
      href: "/referrals",
      title: lang === "en" ? "Referrals & Follow-up Tracking" : lang === "mr" ? "संदर्भ व पाठपुरावा" : "Referrals & Transport",
      sub: lang === "en"
        ? "Create referrals, flag transport/escort needs, and confirm facility attendance"
        : lang === "mr"
        ? "संदर्भ नोंद, वाहन/सोबती गरज आणि उपस्थिती पडताळणी"
        : "Referral bhejein, gadi/saathi zaroorat likhein, aur facility visit pakki karein",
      badge: counts.referrals > 0 ? `${counts.referrals} open` : undefined,
      icon: <ArrowRightLeft size={20} />,
    },
    {
      href: "/community",
      title: lang === "en" ? "Community Activities (VHSND / VHSNC)" : lang === "mr" ? "सामुदायिक उपक्रम (VHSND / VHSNC)" : "VHSND / VHSNC / MAS / JAS",
      sub: lang === "en"
        ? "Sessions, meetings, community action items & village resource / unreached notes"
        : lang === "mr"
        ? "सत्र, बैठका, कृती मुद्दे आणि गाव संसाधन नोंदी"
        : "Sessions, meetings, village issues, action items aur unreached parivar notes",
      badge: `${counts.community}`,
      icon: <CalendarDays size={20} />,
    },
    {
      href: "/worklog",
      title: lang === "en" ? "Diary, Incentives & Govt Schemes" : lang === "mr" ? "डायरी, मानधन व योजना" : "ASHA Diary, Incentives & Yojna",
      sub: lang === "en"
        ? "Daily work log, official scheme reference (JSY/JSSK/PMSMA/Nikshay) & monthly export"
        : lang === "mr"
        ? "दैनंदिन काम, सरकारी योजना माहिती व मासिक सारांश"
        : "Roz ka kaam, yojna jaankari aur mahine ki report export",
      badge: `${counts.worklog}`,
      icon: <NotebookPen size={20} />,
    },
    {
      href: "/followups",
      title: lang === "en" ? "All Follow-ups" : lang === "mr" ? "सर्व फॉलो-अप" : "Saare Follow-ups",
      sub: lang === "en" ? "Pending & completed household follow-up tasks" : lang === "mr" ? "प्रलंबित व पूर्ण कामे" : "Baaki aur poore kiye gaye follow-up",
      icon: <CheckSquare size={20} />,
    },
    {
      href: "/registers",
      title: lang === "en" ? "Visit Registers" : lang === "mr" ? "भेटींचे रजिस्टर" : "Purane Registers",
      sub: lang === "en" ? "Paper & digital structured maternal visit records" : lang === "mr" ? "पेपर व डिजिटल नोंदवही" : "Paper aur digital visit records",
      icon: <BookOpen size={20} />,
    },
    {
      href: "/due",
      title: lang === "en" ? "Route & Due List" : lang === "mr" ? "गावनिहाय कामांची यादी" : "Aaj ki Due List",
      sub: lang === "en" ? "Village-grouped priority list & read-aloud" : lang === "mr" ? "गावनिहाय यादी व ऐकणे" : "Gaon ke hisaab se kaam aur read-aloud",
      icon: <ClipboardList size={20} />,
    },
    {
      href: "/voice-test",
      title: getLocaleStrings(lang).voiceSettings.title,
      sub: getLocaleStrings(lang).voiceSettings.subtitle,
      icon: <Volume2 size={20} />,
    },
    {
      href: "/data",
      title: lang === "en" ? "Offline Backup, Voice & Cloud Sync" : lang === "mr" ? "बॅकअप, आवाज व सिंक" : "Backup, Voice Models & Sync",
      sub: lang === "en" ? "JSON export/restore, local speech models & optional cloud sync" : lang === "mr" ? "JSON बॅकअप, ऑफलाइन आवाज व क्लाउड सिंक" : "Backup file, offline voice aur optional cloud sync",
      icon: <ShieldCheck size={20} />,
    },
  ];

  return (
    <AppShell>
      <TopBar title={lang === "en" ? "ASHA Workspace" : lang === "mr" ? "आशा कार्य साधने" : "ASHA Saathi Tools"} showBack />

      <main className="page-content space-y-5">
        <div className="card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="page-title text-[22px] sm:text-[26px]">
              {lang === "en" ? "All Field Tools" : lang === "mr" ? "सर्व कार्य साधने" : "Sabhi Kaam aur Programmes"}
            </h1>
            <p className="text-[13.5px] text-ink-soft mt-1">
              {lang === "en"
                ? "Works offline on this device. Speak anytime using the Voice Guide."
                : lang === "mr"
                ? "इंटरनेटशिवाय चालते. व्हॉइस गाइडने कधीही बोलून काम करा."
                : "Bina internet bhi kaam karta hai. Voice Guide se bolkar kahin bhi jaayein."}
            </p>
          </div>
          <button type="button" onClick={() => openGuide()} className="btn-accent min-h-[48px] shrink-0">
            <Mic size={17} aria-hidden="true" />
            <span>{lang === "en" ? "Speak Command" : lang === "mr" ? "आवाजाने बोला" : "Bolkar Kholien"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sections.map((s) => (
            <Link key={s.href} href={s.href} style={{ textDecoration: "none" }} className="card card-hover p-4 sm:p-5 flex items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
                {s.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-semibold text-[15.5px] text-ink truncate">{s.title}</h2>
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
