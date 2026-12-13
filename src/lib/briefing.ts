/** briefing.ts – The two sentences Saathi starts the day with, from what is on this phone. */

import type { DueItem } from "./dueList";
import { langPick, type AppLang } from "./lang";

export interface Briefing {
  say: string;
  /** Commands the Voice Guide understands, shown as buttons. */
  options: string[];
}

interface Words {
  count: (n: number) => string;
  none: string;
  first: (name: string, why: string) => string;
  names: (n: number) => string;
  ask: string;
  open: (name: string) => string;
  list: string;
  referrals: string;
  check: string;
}
const W: Record<AppLang, Words> = {
  hi: { count: (n) => `आज ${n} घर देखने हैं।`, none: "आज कोई काम बाकी नहीं है।", first: (n, w) => `सबसे पहले ${n}: ${w}।`, names: (n) => `${n} नाम की स्पेलिंग भी जाँचनी है।`, ask: "कहाँ से शुरू करें?", open: (n) => `${n} का घर खोलो`, list: "आज के काम बताओ", referrals: "रेफरल खोलो", check: "नाम की जाँच खोलो" },
  hinglish: { count: (n) => `Aaj ${n} ghar dekhne hain.`, none: "Aaj koi kaam baaki nahi hai.", first: (n, w) => `Sabse pehle ${n}: ${w}.`, names: (n) => `${n} naam ki spelling bhi jaanchni hai.`, ask: "Kahan se shuru karein?", open: (n) => `${n} ka ghar kholo`, list: "Aaj ke kaam batao", referrals: "Referral kholo", check: "Naam ki jaanch kholo" },
  en: { count: (n) => `Today there ${n === 1 ? "is 1 home" : `are ${n} homes`} to see.`, none: "Nothing is pending today.", first: (n, w) => `First, ${n}: ${w}.`, names: (n) => `${n} ${n === 1 ? "name also needs" : "names also need"} a spelling check.`, ask: "Where shall we start?", open: (n) => `Open ${n}'s house`, list: "What is due today", referrals: "Open referrals", check: "Open name check" },
  mr: { count: (n) => `आज ${n} घरे पाहायची आहेत.`, none: "आज कोणतेही काम बाकी नाही.", first: (n, w) => `सर्वात आधी ${n}: ${w}.`, names: (n) => `${n} नावांचे स्पेलिंगही तपासायचे आहे.`, ask: "कुठून सुरू करूया?", open: (n) => `${n} चे घर उघडा`, list: "आजची कामे सांगा", referrals: "रेफरल उघडा", check: "नावांची तपासणी उघडा" },
  kn: { count: (n) => `ಇಂದು ${n} ಮನೆಗಳನ್ನು ನೋಡಬೇಕು.`, none: "ಇಂದು ಯಾವುದೇ ಕೆಲಸ ಬಾಕಿ ಇಲ್ಲ.", first: (n, w) => `ಮೊದಲು ${n}: ${w}.`, names: (n) => `${n} ಹೆಸರುಗಳ ಕಾಗುಣಿತವನ್ನೂ ಪರಿಶೀಲಿಸಬೇಕು.`, ask: "ಎಲ್ಲಿಂದ ಶುರು ಮಾಡೋಣ?", open: (n) => `Open ${n}'s house`, list: "ಇಂದಿನ ಕೆಲಸ", referrals: "ರೆಫರಲ್", check: "ಹೆಸರು ಪರಿಶೀಲನೆ" },
};

export function buildBriefing(input: {
  hello: string;
  items: DueItem[];
  openReferrals: number;
  namesToCheck: number;
  online: boolean;
  lang: AppLang;
  reason: (item: DueItem) => string;
}): Briefing {
  const w = langPick(W, input.lang);
  const now = input.items.filter((i) => i.priority || i.bucket === "overdue" || i.bucket === "today");
  const homes = new Set(now.map((i) => i.household_id)).size;
  const first = now[0];
  const names = input.online ? input.namesToCheck : 0; // checking a card needs internet
  return {
    say: [
      input.hello,
      homes ? w.count(homes) : w.none,
      first ? w.first(first.household_name, input.reason(first).replace(/[.।]\s*$/, "")) : "",
      names ? w.names(names) : "",
      w.ask,
    ]
      .filter(Boolean)
      .join(" "),
    options: [
      ...(first ? [w.open(first.household_name)] : []),
      ...(homes ? [w.list] : []),
      ...(input.openReferrals ? [w.referrals] : []),
      ...(names ? [w.check] : []),
    ],
  };
}
