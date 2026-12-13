/**
 * NearbyCare – Opens the phone's map with a plain search ("ENT hospital near me"). The app keeps no
 * list of hospitals and sends no position or household data; the map app finds the place.
 */

"use client";

import React from "react";
import { MapPin } from "lucide-react";
import { langPick, type AppLang } from "@/lib/lang";
import { useOnlineStatus } from "@/lib/pwa";

export const CARE_SEARCH = {
  hospital: "government hospital near me",
  phc: "primary health centre near me",
  mother: "maternity hospital near me",
  child: "children hospital near me",
  ent: "ENT hospital near me",
  bone: "orthopaedic spine hospital near me",
} as const;
type Care = keyof typeof CARE_SEARCH;

export const mapHref = (care: Care) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CARE_SEARCH[care])}`;

const COPY: Record<AppLang, { title: string; hint: string; offline: string; kinds: Record<Care, string> }> = {
  hi: {
    title: "पास का अस्पताल", hint: "मैप खुलेगा। जाने से पहले फ़ोन करके पूछ लें।", offline: "इसके लिए इंटरनेट चाहिए। अभी 108 पर कॉल करें।",
    kinds: { hospital: "सरकारी अस्पताल", phc: "स्वास्थ्य केंद्र", mother: "प्रसूति", child: "बच्चों का", ent: "कान, नाक, गला", bone: "हड्डी और रीढ़" },
  },
  hinglish: {
    title: "Paas ka aspatal", hint: "Map khulega. Jaane se pehle phone karke pooch lein.", offline: "Iske liye internet chahiye. Abhi 108 par call karein.",
    kinds: { hospital: "Sarkari aspatal", phc: "Swasthya kendra", mother: "Prasuti", child: "Bachchon ka", ent: "Kaan, naak, gala", bone: "Haddi aur reedh" },
  },
  en: {
    title: "Hospitals near you", hint: "Opens the map. Call the place before you travel.", offline: "This needs internet. Call 108 for now.",
    kinds: { hospital: "Government hospital", phc: "Health centre", mother: "Maternity", child: "Children", ent: "Ear, nose, throat", bone: "Bone and spine" },
  },
  mr: {
    title: "जवळचे रुग्णालय", hint: "नकाशा उघडेल. जाण्यापूर्वी फोन करून विचारा.", offline: "यासाठी इंटरनेट हवे. आता 108 वर कॉल करा.",
    kinds: { hospital: "सरकारी रुग्णालय", phc: "आरोग्य केंद्र", mother: "प्रसूती", child: "मुलांचे", ent: "कान, नाक, घसा", bone: "हाडे आणि मणका" },
  },
  kn: {
    title: "ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆ", hint: "ನಕ್ಷೆ ತೆರೆಯುತ್ತದೆ. ಹೋಗುವ ಮೊದಲು ಕರೆ ಮಾಡಿ ಕೇಳಿ.", offline: "ಇದಕ್ಕೆ ಇಂಟರ್ನೆಟ್ ಬೇಕು. ಈಗ 108 ಗೆ ಕರೆ ಮಾಡಿ.",
    kinds: { hospital: "ಸರ್ಕಾರಿ ಆಸ್ಪತ್ರೆ", phc: "ಆರೋಗ್ಯ ಕೇಂದ್ರ", mother: "ಹೆರಿಗೆ", child: "ಮಕ್ಕಳ", ent: "ಕಿವಿ, ಮೂಗು, ಗಂಟಲು", bone: "ಮೂಳೆ ಮತ್ತು ಬೆನ್ನೆಲುಬು" },
  },
};

export function NearbyCare({ lang }: { lang: AppLang }) {
  const c = langPick(COPY, lang);
  const online = useOnlineStatus();
  return (
    <section className="card p-4 sm:p-5 space-y-3 min-w-0">
      <div>
        <h2 className="text-[18px] font-bold">{c.title}</h2>
        <p className="text-[13.5px] text-ink-soft" role="status">{online ? c.hint : c.offline}</p>
      </div>
      {online && (
        <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {(Object.keys(CARE_SEARCH) as Care[]).map((k) => (
            <li key={k} className="min-w-0">
              <a href={mapHref(k)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 h-full min-h-[56px] px-3 py-2 rounded-2xl border border-line hover:bg-bg-deep text-[14.5px] font-semibold leading-tight">
                <MapPin size={17} className="shrink-0 text-ink-soft" aria-hidden="true" />
                <span className="min-w-0 break-words">{c.kinds[k]}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
