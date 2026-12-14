/**
 * i18n.ts – Complete UI translations for Hinglish ("hi"), English ("en"), and Marathi ("mr").
 * Keeps all UI text strictly in the selected language.
 */

"use client";

import { useEffect, useState } from "react";
import { getLang, setLang, type AppLang } from "./lang";
import { hindiCopy } from "./hindiCopy";
import type { FieldKey, Status } from "./types";
import { FINALE_COPY, type FinaleCopy } from "./finaleCopy";
import { GUIDE_COPY, type GuideCopy } from "./guide/guideCopy";
import { OFFLINE_COPY, type OfflineCopy } from "./offlineCopy";
import enINLocale from "./locales/en-IN.json";
import hiINLocale from "./locales/hi-IN.json";
import mrINLocale from "./locales/mr-IN.json";
import { kannadaCopy } from "./kannadaCopy";
import knINLocale from "./locales/kn-IN.json";
import hinglishLocale from "./locales/hinglish.json";

export type LocaleStrings = typeof enINLocale;

const LOCALE_MAP: Record<AppLang, LocaleStrings> = {
  hi: hiINLocale,
  en: enINLocale,
  mr: mrINLocale,
  kn: knINLocale,
  hinglish: hinglishLocale,
};

export function getLocaleStrings(lang: AppLang): LocaleStrings {
  return LOCALE_MAP[lang] ?? hinglishLocale;
}

export const LANG_CHANGE_EVENT = "asha-lang-change";

export function updateAppLang(lang: AppLang): void {
  setLang(lang);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<AppLang>(LANG_CHANGE_EVENT, { detail: lang }));
  }
}

export function useAppLang(): [AppLang, (next: AppLang) => void] {
  const [lang, setLangState] = useState<AppLang>("hi");

  useEffect(() => {
    setLangState(getLang());

    function onLangEvent(e: Event) {
      const custom = e as CustomEvent<AppLang>;
      if (custom.detail) setLangState(custom.detail);
      else setLangState(getLang());
    }

    function onStorage(e: StorageEvent) {
      if (e.key === "asha.lang" || e.key === null) {
        setLangState(getLang());
      }
    }

    window.addEventListener(LANG_CHANGE_EVENT, onLangEvent);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(LANG_CHANGE_EVENT, onLangEvent);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return [
    lang,
    (next: AppLang) => {
      setLangState(next);
      updateAppLang(next);
    },
  ];
}

/** Copy for the public landing page (/). */
export interface LandingCopy {
  navHow: string;
  navFeatures: string;
  navPrivacy: string;
  login: string;
  eyebrow: string;
  heroLines: [string, string, string];
  heroSub: string;
  ctaSecondary: string;
  loginNote: string;
  howTitle: string;
  steps: { title: string; body: string }[];
  featuresTitle: string;
  features: { title: string; body: string }[];
  honestyTitle: string;
  honestyPoints: string[];
  finalLines: [string, string];
}

export const LANDING: Record<AppLang, LandingCopy> = {
  hi: {
    navHow: "Kaise kaam karta hai",
    navFeatures: "Suvidhayein",
    navPrivacy: "Privacy",
    login: "Log in",
    eyebrow: "ASHA karyakartaon ke liye",
    heroLines: ["Visit boliye.", "Register hum", "bharenge."],
    heroSub:
      "Awaaz se chalne wala saathi. Hindi, Hinglish, English ya Marathi mein boliye – ASHA Saathi visit register bharta hai, har parivaar ki pichhli visit yaad rakhta hai aur adhoore follow-up aage le jaata hai.",
    ctaSecondary: "Kaise kaam karta hai",
    loginNote: "Sign-in jald aa raha hai – abhi Log in isi phone par app kholta hai.",
    howTitle: "Teen kadam",
    steps: [
      { title: "Boliye", body: "Mic dabayein aur visit apne shabdon mein batayein. Chahein to type bhi kar sakti hain." },
      { title: "Jaanchiye", body: "Bolte hi khaane bharte jaate hain. 'Saatva nahi, aathva' jaisa sudhaar samajh aata hai; jo saaf nahi hai woh poocha jaata hai, andaaza nahi lagaya jaata." },
      { title: "Pakka kariye", body: "Dekhiye, pichhli visit ke follow-up band kariye aur save kariye. Parivaar ki timeline isi phone par update hoti hai." },
    ],
    featuresTitle: "Field ke liye bana",
    features: [
      { title: "Live register", body: "Bolte waqt register bharta hua dikhta hai." },
      { title: "Parivaar ki nirantarta", body: "Pichhli pakki visit se kya badla, turant dikhta hai." },
      { title: "Due list", body: "Aaj aur is hafte ke ghar, gaon ke hisaab se." },
      { title: "Navjaat schedule", body: "Aapki di hui delivery taareekh se HBNC visit ki taareekhein." },
      { title: "Bina internet", body: "Install ke baad register, due list aur backup offline chalte hain. Awaaz ke liye internet chahiye; type karna hamesha chalta hai." },
      { title: "Backup aur restore", body: "Backup file save karein aur kisi bhi phone par wapas laayein." },
    ],
    honestyTitle: "Imaandaari se bana",
    honestyPoints: [
      "Records isi phone ke browser mein rehte hain – koi server nahi, abhi koi account nahi.",
      "Koi diagnosis ya chikitsa salah nahi – sirf wahi jo aapne darj kiya.",
      "Jo value boli nahi gayi woh khaali rehti hai; kuch banaya nahi jaata.",
      "Register ke layout sirf udaharan hain, sarkari register nahi.",
    ],
    finalLines: ["Aaj ke daure ke", "liye taiyaar?"],
  },
  en: {
    navHow: "How it works",
    navFeatures: "Features",
    navPrivacy: "Privacy",
    login: "Log in",
    eyebrow: "For ASHA workers",
    heroLines: ["Speak the visit.", "We fill the", "register."],
    heroSub:
      "A voice-first companion for community health workers. Speak in Hindi, Hinglish, English or Marathi – ASHA Saathi fills the visit register, remembers each household's last visit and carries unfinished follow-ups forward.",
    ctaSecondary: "How it works",
    loginNote: "Sign-in is coming soon – for now, Log in opens the app on this device.",
    howTitle: "Three steps",
    steps: [
      { title: "Speak", body: "Tap the mic and describe the visit in your own words. You can always type instead." },
      { title: "Check", body: "Fields fill in as you talk. Corrections like 'saatva nahi, aathva' are understood; anything unclear is asked, never guessed." },
      { title: "Confirm", body: "Review, close last visit's follow-ups and save. The household timeline updates on this device." },
    ],
    featuresTitle: "Built for the field",
    features: [
      { title: "Live register", body: "Watch the register fill in while you speak." },
      { title: "Household continuity", body: "See what changed since the last confirmed visit." },
      { title: "Due list", body: "Today's and this week's homes, grouped by village." },
      { title: "Newborn schedule", body: "HBNC visit dates planned from the delivery date you enter." },
      { title: "Works without internet", body: "Registers, due list and backups work offline once installed. Live voice needs internet; typing always works." },
      { title: "Backup & restore", body: "Save a backup file and restore it on any phone." },
    ],
    honestyTitle: "Honest by design",
    honestyPoints: [
      "Records stay in this browser on this device – no server, no account yet.",
      "No diagnosis or medical advice – only what you recorded.",
      "Values you didn't say stay empty; nothing is invented.",
      "Register layouts are illustrative, not an official government register.",
    ],
    finalLines: ["Ready for today's", "rounds?"],
  },
  mr: {
    navHow: "कसे काम करते",
    navFeatures: "सुविधा",
    navPrivacy: "गोपनीयता",
    login: "लॉग इन",
    eyebrow: "आशा कार्यकर्त्यांसाठी",
    heroLines: ["भेट बोला.", "रजिस्टर आम्ही", "भरतो."],
    heroSub:
      "आवाजावर चालणारा साथी. हिंदी, हिंग्लिश, इंग्रजी किंवा मराठीत बोला – ASHA Saathi भेटीचे रजिस्टर भरते, प्रत्येक कुटुंबाची मागील भेट लक्षात ठेवते आणि अपूर्ण पाठपुरावे पुढे नेते.",
    ctaSecondary: "कसे काम करते",
    loginNote: "साइन-इन लवकरच येत आहे – सध्या लॉग इन याच फोनवर ॲप उघडते.",
    howTitle: "तीन पायऱ्या",
    steps: [
      { title: "बोला", body: "माइक दाबा आणि भेट आपल्या शब्दांत सांगा. हवे तर टाइपही करू शकता." },
      { title: "तपासा", body: "बोलताच रकाने भरत जातात. 'सातवा नाही, आठवा' अशी दुरुस्ती समजते; जे स्पष्ट नाही ते विचारले जाते, अंदाज लावला जात नाही." },
      { title: "पक्के करा", body: "तपासा, मागील भेटीचे पाठपुरावे बंद करा आणि जतन करा. कुटुंबाची टाइमलाइन याच फोनवर अपडेट होते." },
    ],
    featuresTitle: "फील्डसाठी बनवलेले",
    features: [
      { title: "लाइव्ह रजिस्टर", body: "बोलताना रजिस्टर भरताना दिसते." },
      { title: "कुटुंबाची सातत्यता", body: "मागील पक्क्या भेटीपासून काय बदलले ते लगेच दिसते." },
      { title: "देय यादी", body: "आज आणि या आठवड्यातील घरे, गावानुसार." },
      { title: "नवजात वेळापत्रक", body: "तुम्ही दिलेल्या प्रसूती तारखेवरून HBNC भेटींच्या तारखा." },
      { title: "इंटरनेटशिवाय", body: "इन्स्टॉल केल्यावर रजिस्टर, देय यादी आणि बॅकअप ऑफलाइन चालतात. आवाजासाठी इंटरनेट लागते; टाइप करणे नेहमी चालते." },
      { title: "बॅकअप आणि पुनर्संचय", body: "बॅकअप फाइल जतन करा आणि कोणत्याही फोनवर परत आणा." },
    ],
    honestyTitle: "प्रामाणिकपणे बनवलेले",
    honestyPoints: [
      "नोंदी याच फोनच्या ब्राउझरमध्ये राहतात – सर्व्हर नाही, सध्या खाते नाही.",
      "कोणतेही निदान किंवा वैद्यकीय सल्ला नाही – फक्त तुम्ही नोंदवलेले.",
      "न सांगितलेली माहिती रिकामी राहते; काहीही बनवले जात नाही.",
      "रजिस्टरचे लेआउट फक्त उदाहरण आहेत, अधिकृत सरकारी रजिस्टर नाही.",
    ],
    finalLines: ["आजच्या फेरीसाठी", "तयार?"],
  },
  kn: {
    navHow: "ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ",
    navFeatures: "ವೈಶಿಷ್ಟ್ಯಗಳು",
    navPrivacy: "ಗೌಪ್ಯತೆ",
    login: "ಪ್ರವೇಶಿಸಿ",
    eyebrow: "ಆಶಾ ಕಾರ್ಯಕರ್ತೆಯರಿಗಾಗಿ · HI · HG · EN · MR · KN",
    heroLines: ["ಭೇಟಿ ಮಾತನಾಡಿ.", "ರಿಜಿಸ್ಟರ್ ನಾವು", "ತುಂಬುತ್ತೇವೆ."],
    heroSub:
      "ಸಮುದಾಯ ಆರೋಗ್ಯ ಕಾರ್ಯಕರ್ತೆಯರಿಗೆ ಧ್ವನಿ-ಮೊದಲ ಸಂಗಾತಿ. ಕನ್ನಡ, ಹಿಂದಿ, ಇಂಗ್ಲಿಷ್, ಮರಾಠಿ ಅಥವಾ ಹಿಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತನಾಡಿ — ಆಶಾ ಸಾಥಿ ಭೇಟಿ ದಾಖಲಿಸುತ್ತದೆ, ಹಿಂದಿನ ಭೇಟಿಯನ್ನು ನೆನಪಿಟ್ಟುಕೊಳ್ಳುತ್ತದೆ ಮತ್ತು ಬಾಕಿ ಫಾಲೋ-ಅಪ್ ಮುಂದುವರಿಸುತ್ತದೆ.",
    ctaSecondary: "ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ",
    loginNote: "ಈ ಸಾಧನದಲ್ಲಿ ತಕ್ಷಣ ತೆರೆಯುತ್ತದೆ — ಯಾವುದೇ API ಕೀ ಅಗತ್ಯವಿಲ್ಲ.",
    howTitle: "ಮೂರು ಹಂತಗಳು",
    steps: [
      { title: "ಮಾತನಾಡಿ", body: "ಮೈಕ್ ಒತ್ತಿ ನಿಮ್ಮ ಮಾತಿನಲ್ಲಿ ಭೇಟಿಯ ವಿವರ ಹೇಳಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ." },
      { title: "ಪರಿಶೀಲಿಸಿ", body: "ಮಾತನಾಡುವಾಗಲೇ ವಿವರಗಳು ತುಂಬುತ್ತವೆ. ತಿದ್ದುಪಡಿಗಳನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳುತ್ತದೆ." },
      { title: "ಖಚಿತಪಡಿಸಿ", body: "ಹಿಂದಿನ ಫಾಲೋ-ಅಪ್ ಪೂರ್ಣಗೊಳಿಸಿ ಉಳಿಸಿ. ಫೋನ್‌ನಲ್ಲಿಯೇ ಸುರಕ್ಷಿತವಾಗಿರುತ್ತದೆ." },
    ],
    featuresTitle: "ಕ್ಷೇತ್ರ ಕಾರ್ಯಕ್ಕಾಗಿ ನಿರ್ಮಿತ",
    features: [
      { title: "ಲೈವ್ ರಿಜಿಸ್ಟರ್", body: "ನೀವು ಮಾತನಾಡುವಾಗಲೇ ಕ್ಷೇತ್ರಗಳು ಭರ್ತಿಯಾಗುತ್ತವೆ." },
      { title: "ಕುಟುಂಬದ ನಿರಂತರತೆ", body: "ಹಿಂದಿನ ಭೇಟಿಯಿಂದ ಏನು ಬದಲಾಗಿದೆ ಎಂದು ತಕ್ಷಣ ನೋಡಿ." },
      { title: "ಬಾಕಿ ಪಟ್ಟಿ", body: "ಇಂದಿನ ಮತ್ತು ಈ ವಾರದ ಕುಟುಂಬ ಭೇಟಿಗಳು." },
      { title: "ನವಜಾತ ವೇಳಾಪಟ್ಟಿ", body: "ಹೆರಿಗೆ ದಿನಾಂಕದಿಂದ HBNC/HBYC ಮನೆ ಭೇಟಿಗಳು." },
      { title: "ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಕೆಲಸ ಮಾಡುತ್ತದೆ", body: "ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದಿದ್ದರೂ ರಿಜಿಸ್ಟರ್ ಮತ್ತು ಬಾಕಿ ಪಟ್ಟಿ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತವೆ." },
      { title: "ಬ್ಯಾಕಪ್ ಮತ್ತು ಸಿಂಕ್", body: "ಸುರಕ್ಷಿತವಾಗಿ ಫೈಲ್ ಉಳಿಸಿ ಅಥವಾ ಐಚ್ಛಿಕ ಕ್ಲೌಡ್‌ಗೆ ಸಿಂಕ್ ಮಾಡಿ." },
    ],
    honestyTitle: "ಪ್ರಾಮಾಣಿಕವಾಗಿ ನಿರ್ಮಿತ",
    honestyPoints: [
      "ದಾಖಲೆಗಳು ಈ ಫೋನ್‌ನಲ್ಲಿಯೇ ಉಳಿಯುತ್ತವೆ.",
      "ಯಾವುದೇ ವೈದ್ಯಕೀಯ ರೋಗನಿರ್ಣಯ ಅಥವಾ ಸಲಹೆ ನೀಡುವುದಿಲ್ಲ.",
      "ಹೇಳದ ಮಾಹಿತಿಯನ್ನು ಊಹಿಸಿ ತುಂಬುವುದಿಲ್ಲ.",
      "ಇದು ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಪೋರ್ಟಲ್‌ಗೆ ಸಂಪರ್ಕಗೊಂಡಿಲ್ಲ.",
    ],
    finalLines: ["ಇಂದಿನ ಭೇಟಿಗೆ", "ಸಿದ್ಧರಿದ್ದೀರಾ?"],
  },
  hinglish: {
    navHow: "Kaise kaam karta hai",
    navFeatures: "Suvidhayein",
    navPrivacy: "Privacy",
    login: "Log in",
    eyebrow: "ASHA karyakartaon ke liye · HI · HG · EN · MR · KN",
    heroLines: ["Visit boliye.", "Register hum", "bharenge."],
    heroSub:
      "Awaaz se chalne wala saathi. Hindi, Hinglish, English, Marathi ya Kannada mein boliye – ASHA Saathi visit register bharta hai, har parivaar ki pichhli visit yaad rakhta hai aur adhoore follow-up aage le jaata hai.",
    ctaSecondary: "Kaise kaam karta hai",
    loginNote: "Sign-in jald aa raha hai – abhi Log in isi phone par app kholta hai.",
    howTitle: "Teen kadam",
    steps: [
      { title: "Boliye", body: "Mic dabayein aur visit apne shabdon mein batayein. Chahein to type bhi kar sakti hain." },
      { title: "Jaanchiye", body: "Bolte hi khaane bharte jaate hain. 'Saatva nahi, aathva' jaisa sudhaar samajh aata hai." },
      { title: "Pakka kariye", body: "Dekhiye, pichhli visit ke follow-up band kariye aur save kariye." },
    ],
    featuresTitle: "Field ke liye bana",
    features: [
      { title: "Live register", body: "Bolte waqt register bharta hua dikhta hai." },
      { title: "Parivaar ki nirantarta", body: "Pichhli pakki visit se kya badla, turant dikhta hai." },
      { title: "Due list", body: "Aaj aur is hafte jaane wale ghar." },
      { title: "Navjaat schedule", body: "Prasav ki tareekh se HBNC/HBYC daure." },
      { title: "Bina internet", body: "Install hone ke baad register aur due list bina internet ke bhi chalte hain." },
      { title: "Backup aur restore", body: "Backup file save karein aur kisi bhi phone par wapas laayein." },
    ],
    honestyTitle: "Imandari se bana",
    honestyPoints: [
      "Records isi phone mein rehte hain – koi zabardasti server ya API key nahi.",
      "Koi medical diagnosis ya salah nahi – sirf jo aapne darj kiya.",
      "Jo baat nahi batayi gayi, woh khaali rehti hai.",
      "Register ke layouts sirf namuna hain, sarkari portal se jude nahi.",
    ],
    finalLines: ["Aaj ke daure ke liye", "taiyaar?"],
  },
};

export interface Translations {
  disclaimerBold: string;
  disclaimerRest: string;
  home: {
    greeting: string;
    heroLine: string;
    startVisit: string;
    savedRegisters: string;
    recordSingular: string;
    recordPlural: string;
    howItWorks: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
    privacyLink: string;
    chooseLangTitle: string;
    langNote: string;
    privacyTitle: string;
    privacyPoints: string[];
    gotIt: string;
  };
  stepper: {
    bolo: string;
    poocho: string;
    pakkiKaro: string;
  };
  visit: {
    headerTitle: string;
    step1Title: string;
    step1Hint: string;
    tryExample: string;
    typeInstead: string;
    transcriptLabel: string;
    transcriptPlaceholder: string;
    simulatedChip: string;
    simulatedBanner: string;
    micUnavailable: string;
    micListening: string;
    micRetry: string;
    micIdle: string;
    clear: string;
    continueBtn: string;
    demoSheetTitle: string;
    demoSheetBanner: string;
    progressLabel: (answered: number, total: number) => string;
    tapToViewFields: string;
    backToEditNarration: string;
    extractedSheetTitle: string;
    chatPlaceholder: string;
    proceedToConfirm: string;
    listeningShort: string;
  };
  confirm: {
    title: string;
    subtitle: string;
    correctionPrompt: string;
    correctionPlaceholder: string;
    updateBtn: string;
    theekHai: string;
    editBtn: string;
    readBackBtn: string;
    readingBack: string;
    saveBtn: string;
    backToChat: string;
    blockingName: string;
    blockingNextVisit: string;
    blockingVisitDate: string;
    groups: {
      pehchaan: { title: string; subtitle: string };
      garbhavastha: { title: string; subtitle: string };
      agliVisit: { title: string; subtitle: string };
    };
  };
  registers: {
    headerTitle: string;
    totalRecords: (n: number) => string;
    newVisit: string;
    loading: string;
    emptyTitle: string;
    emptySubtitle: string;
    firstVisitBtn: string;
    visitLabel: string;
    nextVisitLabel: string;
    detailTitle: string;
    notFoundTitle: string;
    notFoundSubtitle: string;
    allRecordsBtn: string;
    savedTitle: string;
    bothGenerated: (shortId: string) => string;
    registerTab: string;
    digitalTab: string;
    printBtn: string;
    deleteBtn: string;
    deleteConfirmTitle: string;
    deleteConfirmBody: string;
    deleteYes: string;
    cancel: string;
    registerViewTitle: string;
    registerCaption: string;
    digitalViewTitle: string;
    digitalCaption: string;
    jsonPreview: string;
    copyJson: string;
    copiedJson: string;
    heardLabel: string;
  };
  fields: Record<FieldKey, string>;
  statuses: Record<Status, string>;
  values: {
    yes: string;
    no: string;
    notChecked: string;
  };
  nav: {
    tagline: string;
    home: string;
    households: string;
    visits: string;
    followups: string;
    register: string;
    userLabel: string;
    searchPlaceholder: string;
  };
  dashboard: {
    welcome: string;
    subtitle: string;
    startTitle: string;
    startSubtitle: string;
    statHouseholds: string;
    statVisitsWeek: string;
    statFollowups: string;
    todayFollowups: string;
    recentVisits: string;
    viewAll: string;
    noFollowups: string;
    noMatchingFollowups: string;
    noVisits: string;
    noMatchingVisits: string;
    startFirstVisit: string;
    completedBadge: string;
    demoBadge: string;
    dueToday: string;
    dueTomorrow: string;
    overdue: string;
    noDate: string;
    duePrefix: string;
    footerNote: string;
    privacyDeleteBtn: string;
  };
  households: {
    title: string;
    searchPlaceholder: string;
    newVisit: string;
    showingCount: (shown: number, total: number) => string;
    emptyTitle: string;
    emptySearchTitle: string;
    emptySubtitle: string;
    emptySearchSubtitle: string;
    startFirstVisit: string;
    visitsCount: (n: number) => string;
    lastPrefix: string;
    pendingBadge: (n: number) => string;
    tabOverview: string;
    tabHistory: (n: number) => string;
    tabFollowups: (n: number) => string;
    prevVisitTitle: string;
    noPrevVisit: string;
    viewFullRecord: string;
    notFoundTitle: string;
    notFoundSubtitle: string;
    allHouseholdsBtn: string;
    startVisitBtn: string;
  };
  followups: {
    title: string;
    tabPending: (n: number) => string;
    tabAll: string;
    tabCompleted: string;
    emptyPendingTitle: string;
    emptyPendingSub: string;
    emptyAllTitle: string;
    emptyAllSub: string;
    colHousehold: string;
    colAction: string;
    colDueDate: string;
    colStatus: string;
    colManage: string;
    markDone: string;
    doneBadge: string;
  };
  registerList: {
    title: string;
    searchPlaceholder: string;
    filterAll: (n: number) => string;
    filterRecent: string;
    filterReal: string;
    filterSimulated: string;
    showing: (n: number) => string;
    emptyMatchTitle: string;
    emptyMatchSub: string;
    colBeneficiary: string;
    colVisitDate: string;
    colMonth: string;
    colWeight: string;
    colIron: string;
    colNextVisit: string;
    colSource: string;
    colAction: string;
    openBtn: string;
  };
  visitExtra: {
    privacyBtn: string;
    householdLabel: string;
    householdHint: string;
    addHouseholdBtn: string;
    cancelBtn: string;
    addBtn: string;
    newHouseholdPlaceholder: string;
    autoDetectOption: string;
    replayBtn: string;
    replayingBtn: string;
    openFromLastTitle: string;
    bandKareinHeading: string;
    bandKareinBadge: string;
    liveTranscriptTitle: string;
    editTextBtn: string;
    doneEditingBtn: string;
    liveRecordTitle: string;
    tentativeLabel: string;
    editFieldLabel: string;
    correctionsLabel: string;
    noFieldsYet: string;
    prevVisitPrefix: string;
    pendingFollowupsPrefix: (n: number) => string;
    completedChip: string;
    notDoneChip: string;
  };
  privacy: {
    title: string;
    deleteAllBtn: string;
    closeBtn: string;
    confirmPrompt: string;
    confirmYesBtn: string;
    cancelBtn: string;
    deletedBanner: string;
  };
  ops: {
    navDueList: string;
    navData: string;
    offlineBanner: string;
    offlineMicNote: string;
    backOnline: string;
    saveFailed: string;
    backup: {
      title: string;
      intro: string;
      lastBackup: (when: string) => string;
      neverBackedUp: string;
      unbacked: (n: number) => string;
      downloadBtn: string;
      shareBtn: string;
      restoreTitle: string;
      restoreHint: string;
      chooseFileBtn: string;
      modeMerge: string;
      modeReplace: string;
      replaceWarning: string;
      previewLine: (records: number, households: number, followups: number) => string;
      skippedLine: (n: number) => string;
      restoreBtn: string;
      cancelBtn: string;
      restoredLine: (records: number, households: number, followups: number) => string;
      errInvalidJson: string;
      errWrongFormat: string;
      errNewerVersion: string;
      errWrite: string;
      reminderTitle: string;
      reminderBody: (n: number) => string;
      reminderBtn: string;
      storageProtected: string;
      storageNotProtected: string;
    };
    due: {
      title: string;
      subtitle: string;
      tabToday: (n: number) => string;
      tabWeek: (n: number) => string;
      tabAll: (n: number) => string;
      bucketOverdue: string;
      bucketToday: string;
      bucketWeek: string;
      bucketLater: string;
      bucketNoDate: string;
      kindFollowup: string;
      kindNextVisit: string;
      kindHbnc: (day: number) => string;
      kindNoRecentVisit: (days: number) => string;
      lastVisit: (date: string) => string;
      noVillage: string;
      emptyTitle: string;
      emptySub: string;
      printBtn: string;
      readAloudBtn: string;
      stopReadingBtn: string;
      readAloudIntro: (n: number) => string;
      startVisitBtn: string;
      markDoneBtn: string;
      printTitle: (month: string) => string;
      printNote: string;
      colNo: string;
      colName: string;
      colVillage: string;
      colReason: string;
      colDue: string;
      colDone: string;
      dashboardCard: (today: number, overdue: number) => string;
      dashboardCta: string;
    };
    hbnc: {
      title: string;
      intro: string;
      deliveryDate: string;
      place: string;
      placeInstitutional: string;
      placeHome: string;
      previewTitle: string;
      dayLabel: (day: number) => string;
      skippedNote: (n: number) => string;
      scheduleBtn: string;
      recordBtn: string;
      cancelBtn: string;
      recordedLine: (date: string, place: string) => string;
      createdLine: (n: number) => string;
      followUpTitle: (day: number) => string;
      futureDateError: string;
      guidanceNote: string;
    };
    ui: {
      greetMorning: string;
      greetAfternoon: string;
      greetEvening: string;
      heroDue: (n: number) => string;
      heroAllClear: string;
      heroSpeak: string;
      heroSpeakSub: string;
      progressCaption: string;
      agendaTitle: string;
      agendaEmpty: string;
      newVisitShort: string;
      todayLabel: string;
      overviewTitle: string;
    };
  };
  landing: LandingCopy;
  finale: FinaleCopy;
  off: OfflineCopy;
  guide: GuideCopy;
}

const TRANSLATIONS_BASE = {
  hi: {
    disclaimerBold: "Prototype – demo data only.",
    disclaimerRest: "Yeh sarkari register nahi hai.",
    home: {
      greeting: "Namaste",
      heroLine: "Aaj ke daure ki jaankari bolkar likhwayein",
      startVisit: "Ghar ka daura shuru karein",
      savedRegisters: "Purane record",
      recordSingular: "record",
      recordPlural: "records",
      howItWorks: "Kaise kaam karta hai",
      step1Title: "1. Bolo",
      step1Desc: "Daure ki baat bolein",
      step2Title: "2. Poocho",
      step2Desc: "Chhooti baat poochenge",
      step3Title: "3. Pakki karo",
      step3Desc: "Check kar save karein",
      privacyLink: "Privacy aur seemayein",
      chooseLangTitle: "Bhaasha chunein",
      langNote: "Bhaasha aur uchhaaran ke hisaab se pehchaan badalti hai.",
      privacyTitle: "Privacy aur seemayein",
      privacyPoints: [
        "Records is phone ke browser me save hote hain. Cloud me tabhi jaate hain jab aap sign in karein.",
        "Chrome me voice recognition online service se chalta hai aur internet chahiye.",
        "Bhaasha aur aawaz ke hisaab se pehchaan alag ho sakti hai.",
        "Yeh sabhi layouts sirf demo ke liye hain, kisi sarkari system se jude nahi hain.",
        "Yeh ek prototype hai – asli swaasthya data na bharein.",
      ],
      gotIt: "Samajh aa gaya",
    },
    stepper: {
      bolo: "Bolo",
      poocho: "Poocho",
      pakkiKaro: "Pakki karo",
    },
    visit: {
      headerTitle: "Naya daura",
      step1Title: "Daure ke baare me bolein",
      step1Hint: "Jaise: 'Aaj Sunita ke ghar gayi, saatva mahina…'",
      tryExample: "Udaharan dekhein (demo) →",
      typeInstead: "Type karein",
      transcriptLabel: "Aapki baat",
      transcriptPlaceholder: "Yahan aapki baat dikhegi",
      simulatedChip: "Simulated",
      simulatedBanner: "Simulated demo narration – asli aawaz nahi",
      micUnavailable: "Voice input uplabdh nahi",
      micListening: "Sun rahi hoon… bolte rahiye",
      micRetry: "Dobara bolne ke liye dabao",
      micIdle: "Bolne ke liye mic dabao",
      clear: "Clear",
      continueBtn: "Aage badhein",
      demoSheetTitle: "Demo narrations (simulated)",
      demoSheetBanner: "Demo narrations (simulated) – asli aawaz nahi",
      progressLabel: (a, t) => `${t} mein se ${a} pata chal gaya`,
      tapToViewFields: "Nikali gayi jaankari dekhne ke liye dabao",
      backToEditNarration: "← Wapas / Baat badlein",
      extractedSheetTitle: "Abhi tak mili jaankari",
      chatPlaceholder: "Jawab likhein ya bolein…",
      proceedToConfirm: "Aage badhein / Pakki karo →",
      listeningShort: "Sun rahi hoon…",
    },
    confirm: {
      title: "Pakki karo",
      subtitle: "Ek baar sab jaankari check kar lijiye",
      correctionPrompt: "Kuch badalna hai? Bolein ya likhein",
      correctionPlaceholder: "Jaise: Weight 56 kilo hai",
      updateBtn: "Update",
      theekHai: "Theek hai",
      editBtn: "Badlein",
      readBackBtn: "Padhkar sunein",
      readingBack: "Sunaa rahi hoon…",
      saveBtn: "Sahi hai, save karein",
      backToChat: "← Wapas / Chat par jaayein",
      blockingName: "Pehle mahila ka naam batayein",
      blockingNextVisit: "Pehle agli visit ki date confirm karein",
      blockingVisitDate: "Pehle aaj ki visit date confirm karein",
      groups: {
        pehchaan: { title: "Pehchaan", subtitle: "Naam aur taareekh" },
        garbhavastha: { title: "Garbhavastha", subtitle: "Jaanch aur goli" },
        agliVisit: { title: "Agli visit", subtitle: "Agali mulaakat" },
      },
    },
    registers: {
      headerTitle: "Purane record",
      totalRecords: (n) => `Kul records: ${n}`,
      newVisit: "+ Naya daura",
      loading: "Records load ho rahe hain…",
      emptyTitle: "Abhi koi record nahi",
      emptySubtitle: "Pehla daura shuru karne ke liye neeche dabao",
      firstVisitBtn: "Pehla daura shuru karein",
      visitLabel: "Mulaakat",
      nextVisitLabel: "Agli visit",
      detailTitle: "Record Detail",
      notFoundTitle: "Record nahi mila",
      notFoundSubtitle: "Ho sakta hai yeh record delete ho gaya ho.",
      allRecordsBtn: "← Sab records dekhein",
      savedTitle: "Record ban gaya",
      bothGenerated: (id) => `Dono view record #${id} se bane hain`,
      registerTab: "Register view",
      digitalTab: "Digital record",
      printBtn: "Print",
      deleteBtn: "Delete",
      deleteConfirmTitle: "Record delete karein?",
      deleteConfirmBody: "Yeh record device se hamesha ke liye hat jayega.",
      deleteYes: "Haan, delete karein",
      cancel: "Radd karein",
      registerViewTitle: "Register view",
      registerCaption: "Udaharan layout – yeh sarkari register nahi hai",
      digitalViewTitle: "Digital record",
      digitalCaption: "Udaharan digital record – kisi sarkari system se juda nahi hai",
      jsonPreview: "JSON Preview (read-only)",
      copyJson: "Copy JSON",
      copiedJson: "JSON copy ho gaya!",
      heardLabel: "Suna:",
    },
    fields: {
      woman_name: "Mahila ka Naam",
      pregnancy_month: "Garbh ka Mahina",
      weight_kg: "Wajan (kg)",
      iron_given: "Iron ki Goli",
      hemoglobin: "Hemoglobin (Hb)",
      next_visit: "Agli Visit",
      blood_pressure: "Blood Pressure",
      visit_date: "Mulaakat ki Taareekh",
    },
    statuses: {
      confirmed: "Pakka",
      extracted: "Mila",
      assumed: "Andaza",
      needs_check: "Jaanch karein",
      not_recorded: "Darj nahi",
      missing: "Baaki",
    },
    values: {
      yes: "Haan",
      no: "Nahi",
      notChecked: "Jaanch nahi hui",
    },
    nav: {
      tagline: "Awaaz se ghar-ghar jaankari",
      home: "Home",
      households: "Parivar",
      visits: "Daura",
      followups: "Follow-ups",
      register: "Register",
      userLabel: "ASHA User",
      searchPlaceholder: "Parivar ya naam khojein...",
    },
    dashboard: {
      welcome: "Namaste, User",
      subtitle: "Aaj ke ghar ke daure jaari rakhein.",
      startTitle: "Naya Daura Shuru Karein",
      startSubtitle: "Daure ke baare me bolkar record banayein",
      statHouseholds: "Kul Parivar",
      statVisitsWeek: "Is Hafte ke Daure",
      statFollowups: "Baaki Follow-ups",
      todayFollowups: "Aaj ke Follow-ups",
      recentVisits: "Haal ke Daure",
      viewAll: "Sab dekhein",
      noFollowups: "Abhi koi baaki follow-up nahi hai.",
      noMatchingFollowups: "Koi follow-up nahi mila.",
      noVisits: "Abhi koi daura darj nahi hai.",
      noMatchingVisits: "Koi daura nahi mila.",
      startFirstVisit: "Pehla daura shuru karein",
      completedBadge: "Pakka",
      demoBadge: "Demo",
      dueToday: "Aaj",
      dueTomorrow: "Kal",
      overdue: "Samay par nahi hua",
      noDate: "Taareekh nahi",
      duePrefix: "Taareekh:",
      footerNote: "Prototype – demo data · Sarkari register nahi · Sirf is device par save hota hai",
      privacyDeleteBtn: "Privacy, Seemayein aur Data Hatayein",
    },
    households: {
      title: "Parivar",
      searchPlaceholder: "Parivar ya gaon khojein...",
      newVisit: "+ Naya Daura",
      showingCount: (s, t) => `${t} me se ${s} parivar`,
      emptyTitle: "Abhi koi parivar darj nahi",
      emptySearchTitle: "Koi parivar nahi mila",
      emptySubtitle: "Pehla daura shuru karne par parivar profile apne aap ban jayega.",
      emptySearchSubtitle: "Doosra naam likhkar dekhein.",
      startFirstVisit: "Pehla daura shuru karein",
      visitsCount: (n) => `${n} ${n === 1 ? "daura" : "daure"}`,
      lastPrefix: "Aakhiri:",
      pendingBadge: (n) => `${n} baaki`,
      tabOverview: "Jaankari",
      tabHistory: (n) => `Daure (${n})`,
      tabFollowups: (n) => `Follow-ups (${n})`,
      prevVisitTitle: "Pichhli Pakki Visit",
      noPrevVisit: "Is parivar ke liye abhi koi pichhli visit darj nahi hai.",
      viewFullRecord: "Poora record dekhein",
      notFoundTitle: "Parivar nahi mila",
      notFoundSubtitle: "Ho sakta hai yeh profile hata diya gaya ho.",
      allHouseholdsBtn: "Sab parivar dekhein",
      startVisitBtn: "Daura shuru karein",
    },
    followups: {
      title: "Follow-ups",
      tabPending: (n) => `Baaki (${n})`,
      tabAll: "Sabhi",
      tabCompleted: "Poore hue",
      emptyPendingTitle: "Koi baaki follow-up nahi hai",
      emptyPendingSub: "Sabhi tay kaam poore ho chuke hain.",
      emptyAllTitle: "Abhi koi follow-up nahi",
      emptyAllSub: "Daura save karne par follow-ups yahan dikhenge.",
      colHousehold: "Parivar",
      colAction: "Kaam / Follow-up",
      colDueDate: "Taareekh",
      colStatus: "Sthiti",
      colManage: "Action",
      markDone: "Poora hua",
      doneBadge: "Poora",
    },
    registerList: {
      title: "Register aur Daure",
      searchPlaceholder: "Naam, taareekh ya baat khojein...",
      filterAll: (n) => `Sab (${n})`,
      filterRecent: "Pichhle 7 din",
      filterReal: "Live / Type kiya hua",
      filterSimulated: "Demo / Simulated",
      showing: (n) => `${n} record dikh rahe hain`,
      emptyMatchTitle: "Koi record nahi mila",
      emptyMatchSub: "Khoj ya filter badalkar dekhein.",
      colBeneficiary: "Mahila ka Naam",
      colVisitDate: "Mulaakat",
      colMonth: "Mahina",
      colWeight: "Wajan",
      colIron: "Iron",
      colNextVisit: "Agli Visit",
      colSource: "Tarika",
      colAction: "Dekhein",
      openBtn: "Kholein",
    },
    visitExtra: {
      privacyBtn: "Privacy",
      householdLabel: "Parivar / Mahila chunein",
      householdHint: "Pehle se darj parivar chunein ya bolte samay naam batayein.",
      addHouseholdBtn: "+ Naya Parivar",
      cancelBtn: "Radd karein",
      addBtn: "Jodein",
      newHouseholdPlaceholder: "Mahila ya parivar ka naam likhein...",
      autoDetectOption: "Awaaz se khud pehchanein / Naya parivar",
      replayBtn: "Demo replay chalayein (simulated)",
      replayingBtn: "Demo chal raha hai...",
      openFromLastTitle: "Pichhli visit ke baaki kaam",
      bandKareinHeading: "Poore hue follow-ups – Band karein?",
      bandKareinBadge: "Band karein?",
      liveTranscriptTitle: "Live Transcript",
      editTextBtn: "Badlein",
      doneEditingBtn: "Theek hai",
      liveRecordTitle: "Live Record",
      tentativeLabel: "sun raha hoon",
      editFieldLabel: "Badlein",
      correctionsLabel: "Sudhar (Corrections)",
      noFieldsYet: "Bolna shuru karein – jaankari yahan apne aap bharegi.",
      prevVisitPrefix: "Pichhli pakki visit",
      pendingFollowupsPrefix: (n) => `Baaki follow-ups (${n})`,
      completedChip: "Poora hua",
      notDoneChip: "Nahi hua",
    },
    privacy: {
      title: "Privacy, Seemayein aur Data",
      deleteAllBtn: "Saara data hatayein",
      closeBtn: "Band karein",
      confirmPrompt: "Kya aap pakka saara data hatana chahte hain? Is device par save sabhi daure, parivar aur follow-ups hamesha ke liye mit jayenge.",
      confirmYesBtn: "Haan, saara data hatayein",
      cancelBtn: "Radd karein",
      deletedBanner: "Is device se sabhi daure, parivar aur follow-ups hata diye gaye hain.",
    },
    ops: {
      navDueList: "Due List",
      navData: "Backup",
      offlineBanner: "Internet nahi hai – app chalta rahega. Visit type karke save kar sakti hain.",
      offlineMicNote: "Awaaz (mic) ke liye internet chahiye. Abhi likh kar darj karein.",
      backOnline: "Internet wapas aa gaya.",
      saveFailed: "Visit save nahi hui – phone ki memory bhari ho sakti hai. Draft surakshit hai; jagah khaali karke dobara 'Save' dabayein.",
      backup: {
        title: "Backup aur Restore",
        intro: "Saara data sirf is phone par hai. Phone kho jaaye ya browser saaf ho jaaye to data mit sakta hai – backup file sambhaal kar rakhein (WhatsApp par khud ko bhejein ya Drive mein).",
        lastBackup: (when) => `Pichhla backup: ${when}`,
        neverBackedUp: "Abhi tak koi backup nahi liya gaya.",
        unbacked: (n) => `${n} visit(s) ka backup baaki hai.`,
        downloadBtn: "Backup file download karein",
        shareBtn: "Backup bhejein (WhatsApp / Drive)",
        restoreTitle: "Backup se wapas laayein",
        restoreHint: "Naye phone par purani backup file chunein.",
        chooseFileBtn: "Backup file chunein",
        modeMerge: "Jodein (is phone ka data bhi rahega)",
        modeReplace: "Badlein (is phone ka data hata kar sirf file ka data)",
        replaceWarning: "Dhyan dein: is phone par jo data file mein nahi hai, woh hat jayega.",
        previewLine: (r, h, f) => `File mein: ${r} visit, ${h} parivar, ${f} follow-up`,
        skippedLine: (n) => `${n} kharab entries chhod di jayengi.`,
        restoreBtn: "Restore karein",
        cancelBtn: "Radd karein",
        restoredLine: (r, h, f) => `Restore ho gaya – ab ${r} visit, ${h} parivar, ${f} follow-up.`,
        errInvalidJson: "Yeh file padhi nahi ja saki. Sahi backup file chunein.",
        errWrongFormat: "Yeh ASHA Saathi ki backup file nahi hai.",
        errNewerVersion: "Yeh backup app ke naye version ka hai. Pehle app update karein.",
        errWrite: "Phone ki memory bhari hai – restore nahi hua. Purana data waisa hi hai.",
        reminderTitle: "Backup le lijiye",
        reminderBody: (n) => `${n} visit sirf is phone par hain. Ek tap mein backup lein.`,
        reminderBtn: "Backup lein",
        storageProtected: "Browser ko data na mitaane ke liye kaha gaya hai (persistent storage chalu).",
        storageNotProtected: "Browser jagah kam hone par data mita sakta hai – app ko Home screen par install karein aur backup lein.",
      },
      due: {
        title: "Due List – Aaj kiske ghar jaana hai",
        subtitle: "Follow-up, agli visit ki taareekh aur newborn visits se apne aap bani list.",
        tabToday: (n) => `Aaj + Baaki (${n})`,
        tabWeek: (n) => `Is hafte (${n})`,
        tabAll: (n) => `Sab (${n})`,
        bucketOverdue: "Samay nikal gaya",
        bucketToday: "Aaj",
        bucketWeek: "Is hafte",
        bucketLater: "Baad mein",
        bucketNoDate: "Taareekh nahi",
        kindFollowup: "Follow-up",
        kindNextVisit: "Agli visit tay thi",
        kindHbnc: (d) => `Newborn visit – din ${d}`,
        kindNoRecentVisit: (d) => `${d}+ din se koi visit nahi`,
        lastVisit: (d) => `Pichhli visit: ${d}`,
        noVillage: "Gaon nahi likha",
        emptyTitle: "Koi visit baaki nahi",
        emptySub: "Is samay ke liye koi follow-up ya tay visit nahi hai.",
        printBtn: "Print / PDF",
        readAloudBtn: "Sunaiye",
        stopReadingBtn: "Rokiye",
        readAloudIntro: (n) => `Aaj ${n} ghar jaana hai.`,
        startVisitBtn: "Visit shuru",
        markDoneBtn: "Ho gaya",
        printTitle: (m) => `Due List – ${m}`,
        printNote: "Device par darj data se bani list. Sarkari format nahi – sirf yojana ke liye.",
        colNo: "Kr.",
        colName: "Naam",
        colVillage: "Gaon",
        colReason: "Kaaran",
        colDue: "Taareekh",
        colDone: "Hua ✓",
        dashboardCard: (today, overdue) => `Aaj ${today} visit · ${overdue} ka samay nikal gaya`,
        dashboardCta: "Due list dekhein",
      },
      hbnc: {
        title: "Delivery & Newborn visits (HBNC)",
        intro: "Delivery ki taareekh darj karein – newborn ghar visits apne aap follow-up mein jud jayengi.",
        deliveryDate: "Delivery ki taareekh",
        place: "Delivery kahan hui",
        placeInstitutional: "Aspatal / sanstha",
        placeHome: "Ghar par",
        previewTitle: "Banne wali visits",
        dayLabel: (d) => `Din ${d}`,
        skippedNote: (n) => `${n} purani visit ki taareekh 7 din se zyada beet chuki hai – nahi jodi jayegi.`,
        scheduleBtn: "Visits jodein",
        recordBtn: "Delivery darj karein",
        cancelBtn: "Radd karein",
        recordedLine: (d, p) => `Delivery: ${d} (${p})`,
        createdLine: (n) => `${n} newborn visit follow-up mein jodi gayi.`,
        followUpTitle: (d) => `Newborn ghar visit (HBNC) – din ${d}`,
        futureDateError: "Delivery ki taareekh aaj ya pehle ki honi chahiye.",
        guidanceNote: "Sirf taareekhon ki yojana – koi chikitsa salah nahi. Apni ANM se schedule pakka karein.",
      },
      ui: {
        greetMorning: "Suprabhat",
        greetAfternoon: "Namaste",
        greetEvening: "Shubh sandhya",
        heroDue: (n) => (n === 1 ? "Aaj 1 ghar jaana hai" : `Aaj ${n} ghar jaane hain`),
        heroAllClear: "Aaj ke sabhi kaam poore – shabaash!",
        heroSpeak: "Bolkar nayi visit",
        heroSpeakSub: "Mic dabayein aur apni bhasha mein bolein",
        progressCaption: "aaj poore",
        agendaTitle: "Aaj ka agenda",
        agendaEmpty: "Aaj koi visit tay nahi hai.",
        newVisitShort: "Nayi visit",
        todayLabel: "Aaj",
        overviewTitle: "Ek nazar mein",
      },
    },
    landing: LANDING.hi,
    finale: FINALE_COPY.hi,
    off: OFFLINE_COPY.hi,
    guide: GUIDE_COPY.hi,
  },

  en: {
    disclaimerBold: "Prototype – demo data only.",
    disclaimerRest: "Not an official government register.",
    home: {
      greeting: "Hello",
      heroLine: "Speak your visit notes – we'll fill the register",
      startVisit: "Start household visit",
      savedRegisters: "Saved registers",
      recordSingular: "record",
      recordPlural: "records",
      howItWorks: "How it works",
      step1Title: "1. Speak",
      step1Desc: "Narrate your visit notes",
      step2Title: "2. Clarify",
      step2Desc: "Answer quick follow-ups",
      step3Title: "3. Confirm",
      step3Desc: "Review and save",
      privacyLink: "Privacy and limitations",
      chooseLangTitle: "Choose language",
      langNote: "Recognition quality varies by language and accent.",
      privacyTitle: "Privacy and limitations",
      privacyPoints: [
        "Records are saved in this phone's browser. They go to the cloud only if you sign in.",
        "In Chrome, speech recognition is processed by the browser's online speech service and needs internet.",
        "Recognition quality varies by language, accent, and background noise.",
        "All register and digital layouts are illustrative and not connected to any government system.",
        "This is a prototype using demo data only.",
      ],
      gotIt: "Got it",
    },
    stepper: {
      bolo: "Speak",
      poocho: "Clarify",
      pakkiKaro: "Confirm",
    },
    visit: {
      headerTitle: "New visit",
      step1Title: "Tell us about the visit",
      step1Hint: "Example: 'Visited Sunita today, seventh month, weight 54 kg…'",
      tryExample: "Try an example (demo) →",
      typeInstead: "Type instead",
      transcriptLabel: "Your notes",
      transcriptPlaceholder: "Your spoken or typed notes will appear here",
      simulatedChip: "Simulated",
      simulatedBanner: "Simulated demo narration – not live voice",
      micUnavailable: "Voice input unavailable",
      micListening: "Listening… keep speaking",
      micRetry: "Tap to try again",
      micIdle: "Tap mic to speak",
      clear: "Clear",
      continueBtn: "Continue",
      demoSheetTitle: "Demo narrations (simulated)",
      demoSheetBanner: "Demo narrations (simulated) – not live voice",
      progressLabel: (a, t) => `${a} of ${t} fields captured`,
      tapToViewFields: "Tap to view extracted fields",
      backToEditNarration: "← Back / Edit narration",
      extractedSheetTitle: "Captured fields so far",
      chatPlaceholder: "Type or speak your answer…",
      proceedToConfirm: "Continue to confirm →",
      listeningShort: "Listening…",
    },
    confirm: {
      title: "Confirm record",
      subtitle: "Please review all details before saving",
      correctionPrompt: "Need to change something? Speak or type",
      correctionPlaceholder: "e.g. Weight is 56 kg",
      updateBtn: "Update",
      theekHai: "Confirm",
      editBtn: "Edit",
      readBackBtn: "Read back",
      readingBack: "Reading back…",
      saveBtn: "Looks right, save record",
      backToChat: "← Back to chat",
      blockingName: "Please enter the woman's name first",
      blockingNextVisit: "Please confirm the proposed next visit date first",
      blockingVisitDate: "Please confirm today's visit date first",
      groups: {
        pehchaan: { title: "Identity", subtitle: "Name & Visit Date" },
        garbhavastha: { title: "Pregnancy & Check-up", subtitle: "Month, Weight, Iron & Hb" },
        agliVisit: { title: "Next Visit", subtitle: "Follow-up Date" },
      },
    },
    registers: {
      headerTitle: "Saved registers",
      totalRecords: (n) => `Total records: ${n}`,
      newVisit: "+ New visit",
      loading: "Loading records…",
      emptyTitle: "No records yet",
      emptySubtitle: "Start your first household visit below",
      firstVisitBtn: "Start first visit",
      visitLabel: "Visit",
      nextVisitLabel: "Next visit",
      detailTitle: "Record Detail",
      notFoundTitle: "Record not found",
      notFoundSubtitle: "This record may have been deleted or the ID is invalid.",
      allRecordsBtn: "← View all records",
      savedTitle: "Record saved",
      bothGenerated: (id) => `Both views generated from record #${id}`,
      registerTab: "Register view",
      digitalTab: "Digital record",
      printBtn: "Print",
      deleteBtn: "Delete",
      deleteConfirmTitle: "Delete this record?",
      deleteConfirmBody: "This record will be permanently removed from this device.",
      deleteYes: "Yes, delete",
      cancel: "Cancel",
      registerViewTitle: "Register view",
      registerCaption: "Illustrative layout – not an official government register",
      digitalViewTitle: "Digital record",
      digitalCaption: "Illustrative structured record – not connected to any government system",
      jsonPreview: "JSON Preview (read-only)",
      copyJson: "Copy JSON",
      copiedJson: "JSON copied!",
      heardLabel: "Heard:",
    },
    fields: {
      woman_name: "Woman's Name",
      pregnancy_month: "Pregnancy Month",
      weight_kg: "Weight (kg)",
      iron_given: "Iron Tablets",
      hemoglobin: "Hemoglobin (Hb)",
      next_visit: "Next Visit",
      blood_pressure: "Blood Pressure",
      visit_date: "Visit Date",
    },
    statuses: {
      confirmed: "Confirmed",
      extracted: "Extracted",
      assumed: "Assumed",
      needs_check: "Typo check",
      not_recorded: "Not recorded",
      missing: "Missing",
    },
    values: {
      yes: "Yes",
      no: "No",
      notChecked: "Not checked",
    },
    nav: {
      tagline: "Voice-first field companion",
      home: "Home",
      households: "Households",
      visits: "Visits",
      followups: "Follow-ups",
      register: "Register",
      userLabel: "ASHA User",
      searchPlaceholder: "Search household or member...",
    },
    dashboard: {
      welcome: "Hello, User",
      subtitle: "Continue your household visits cleanly.",
      startTitle: "Start a New Visit",
      startSubtitle: "Speak about a household visit to fill the record",
      statHouseholds: "Total Households",
      statVisitsWeek: "Visits This Week",
      statFollowups: "Pending Follow-ups",
      todayFollowups: "Today's Follow-ups",
      recentVisits: "Recent Visits",
      viewAll: "View all",
      noFollowups: "No pending follow-ups.",
      noMatchingFollowups: "No matching follow-ups.",
      noVisits: "No visits recorded yet.",
      noMatchingVisits: "No matching visits.",
      startFirstVisit: "Start your first visit",
      completedBadge: "Confirmed",
      demoBadge: "Demo",
      dueToday: "Due today",
      dueTomorrow: "Due tomorrow",
      overdue: "Overdue",
      noDate: "No date",
      duePrefix: "Due",
      footerNote: "Prototype – synthetic demo data · Not an official government register · Stored locally on this device",
      privacyDeleteBtn: "Privacy, Limitations & Delete All Data",
    },
    households: {
      title: "Households",
      searchPlaceholder: "Search household or village...",
      newVisit: "+ New Visit",
      showingCount: (s, t) => `Showing ${s} of ${t} household${t === 1 ? "" : "s"}`,
      emptyTitle: "No households yet",
      emptySearchTitle: "No households match your search",
      emptySubtitle: "Start your first visit to automatically create a household profile.",
      emptySearchSubtitle: "Try searching with a different name.",
      startFirstVisit: "Start first visit",
      visitsCount: (n) => `${n} visit${n === 1 ? "" : "s"}`,
      lastPrefix: "Last:",
      pendingBadge: (n) => `${n} pending`,
      tabOverview: "Overview",
      tabHistory: (n) => `Visit History (${n})`,
      tabFollowups: (n) => `Follow-ups (${n})`,
      prevVisitTitle: "Previous Confirmed Visit",
      noPrevVisit: "No previous visits recorded yet for this household.",
      viewFullRecord: "View full visit record",
      notFoundTitle: "Household not found",
      notFoundSubtitle: "This household profile may have been removed.",
      allHouseholdsBtn: "All households",
      startVisitBtn: "Start visit",
    },
    followups: {
      title: "Follow-ups",
      tabPending: (n) => `Pending (${n})`,
      tabAll: "All",
      tabCompleted: "Completed",
      emptyPendingTitle: "No pending follow-ups",
      emptyPendingSub: "All scheduled follow-up items are complete.",
      emptyAllTitle: "Nothing here yet",
      emptyAllSub: "Complete a visit to see follow-up items here.",
      colHousehold: "Household",
      colAction: "Follow-up",
      colDueDate: "Due Date",
      colStatus: "Status",
      colManage: "Action",
      markDone: "Mark done",
      doneBadge: "Done",
    },
    registerList: {
      title: "Register & Visits",
      searchPlaceholder: "Search name, date or notes...",
      filterAll: (n) => `All (${n})`,
      filterRecent: "Last 7 days",
      filterReal: "Live / Typed",
      filterSimulated: "Demo / Simulated",
      showing: (n) => `Showing ${n} record${n === 1 ? "" : "s"}`,
      emptyMatchTitle: "No matching records",
      emptyMatchSub: "Try clearing your search or changing the filter.",
      colBeneficiary: "Beneficiary",
      colVisitDate: "Visit Date",
      colMonth: "Month",
      colWeight: "Weight",
      colIron: "Iron",
      colNextVisit: "Next Visit",
      colSource: "Source",
      colAction: "Action",
      openBtn: "Open",
    },
    visitExtra: {
      privacyBtn: "Privacy",
      householdLabel: "Household / Beneficiary",
      householdHint: "Select an existing household or speak the name during your visit.",
      addHouseholdBtn: "+ Add Household",
      cancelBtn: "Cancel",
      addBtn: "Add",
      newHouseholdPlaceholder: "Enter beneficiary or household name...",
      autoDetectOption: "Auto-detect from voice / new household",
      replayBtn: "Replay demo (simulated)",
      replayingBtn: "Replaying demo...",
      openFromLastTitle: "Open from last visit",
      bandKareinHeading: "Follow-ups addressed — Close them?",
      bandKareinBadge: "Close?",
      liveTranscriptTitle: "Live Transcript",
      editTextBtn: "Edit",
      doneEditingBtn: "Done",
      liveRecordTitle: "Live Record",
      tentativeLabel: "Listening...",
      editFieldLabel: "Edit",
      correctionsLabel: "Corrections",
      noFieldsYet: "Start speaking – extracted details will appear here live.",
      prevVisitPrefix: "Previous confirmed visit",
      pendingFollowupsPrefix: (n) => `Pending follow-ups (${n})`,
      completedChip: "Completed",
      notDoneChip: "Not done",
    },
    privacy: {
      title: "Privacy, Limitations & Data",
      deleteAllBtn: "Delete all data",
      closeBtn: "Close",
      confirmPrompt: "Are you sure? This will permanently erase all saved visits, households, and follow-ups on this device.",
      confirmYesBtn: "Yes, delete all data",
      cancelBtn: "Cancel",
      deletedBanner: "All local visits, households, and follow-ups have been deleted from this device.",
    },
    ops: {
      navDueList: "Due List",
      navData: "Backup",
      offlineBanner: "You're offline – the app still works. Type the visit note and save as usual.",
      offlineMicNote: "Voice input needs internet. Type the note for now.",
      backOnline: "Back online.",
      saveFailed: "The visit was NOT saved – the phone's storage may be full. Your draft is kept; free up space and tap Save again.",
      backup: {
        title: "Backup & Restore",
        intro: "All data lives only on this phone. If the phone is lost or browser data is cleared, it is gone – keep a backup file safe (send it to yourself on WhatsApp or save to Drive).",
        lastBackup: (when) => `Last backup: ${when}`,
        neverBackedUp: "No backup taken yet.",
        unbacked: (n) => `${n} visit(s) not yet backed up.`,
        downloadBtn: "Download backup file",
        shareBtn: "Share backup (WhatsApp / Drive)",
        restoreTitle: "Restore from backup",
        restoreHint: "On a new phone, pick your earlier backup file.",
        chooseFileBtn: "Choose backup file",
        modeMerge: "Merge (keep this phone's data too)",
        modeReplace: "Replace (remove this phone's data, use only the file)",
        replaceWarning: "Careful: data on this phone that is not in the file will be removed.",
        previewLine: (r, h, f) => `File contains: ${r} visits, ${h} households, ${f} follow-ups`,
        skippedLine: (n) => `${n} damaged entries will be skipped.`,
        restoreBtn: "Restore",
        cancelBtn: "Cancel",
        restoredLine: (r, h, f) => `Restored – now ${r} visits, ${h} households, ${f} follow-ups.`,
        errInvalidJson: "This file could not be read. Pick a valid backup file.",
        errWrongFormat: "This is not an ASHA Saathi backup file.",
        errNewerVersion: "This backup is from a newer version of the app. Update the app first.",
        errWrite: "Phone storage is full – restore failed. Your existing data is unchanged.",
        reminderTitle: "Take a backup",
        reminderBody: (n) => `${n} visits exist only on this phone. Back them up in one tap.`,
        reminderBtn: "Back up now",
        storageProtected: "The browser has been asked not to clear this data (persistent storage on).",
        storageNotProtected: "The browser may clear data when space is low – install the app to the home screen and keep backups.",
      },
      due: {
        title: "Due List – Who to visit today",
        subtitle: "Built automatically from follow-ups, next-visit dates and newborn visits.",
        tabToday: (n) => `Today + Overdue (${n})`,
        tabWeek: (n) => `This week (${n})`,
        tabAll: (n) => `All (${n})`,
        bucketOverdue: "Overdue",
        bucketToday: "Today",
        bucketWeek: "This week",
        bucketLater: "Later",
        bucketNoDate: "No date",
        kindFollowup: "Follow-up",
        kindNextVisit: "Scheduled next visit",
        kindHbnc: (d) => `Newborn visit – day ${d}`,
        kindNoRecentVisit: (d) => `No visit in ${d}+ days`,
        lastVisit: (d) => `Last visit: ${d}`,
        noVillage: "Village not recorded",
        emptyTitle: "Nothing due",
        emptySub: "No follow-ups or scheduled visits for this period.",
        printBtn: "Print / PDF",
        readAloudBtn: "Read aloud",
        stopReadingBtn: "Stop",
        readAloudIntro: (n) => `${n} homes to visit today.`,
        startVisitBtn: "Start visit",
        markDoneBtn: "Done",
        printTitle: (m) => `Due List – ${m}`,
        printNote: "Generated from data recorded on this device. Not an official format – for planning only.",
        colNo: "No.",
        colName: "Name",
        colVillage: "Village",
        colReason: "Reason",
        colDue: "Due",
        colDone: "Done ✓",
        dashboardCard: (today, overdue) => `${today} visits today · ${overdue} overdue`,
        dashboardCta: "Open due list",
      },
      hbnc: {
        title: "Delivery & newborn visits (HBNC)",
        intro: "Record the delivery date – newborn home visits are added to follow-ups automatically.",
        deliveryDate: "Delivery date",
        place: "Place of delivery",
        placeInstitutional: "Hospital / facility",
        placeHome: "Home",
        previewTitle: "Visits that will be added",
        dayLabel: (d) => `Day ${d}`,
        skippedNote: (n) => `${n} visit date(s) are more than 7 days past – they will not be added.`,
        scheduleBtn: "Add visits",
        recordBtn: "Record delivery",
        cancelBtn: "Cancel",
        recordedLine: (d, p) => `Delivery: ${d} (${p})`,
        createdLine: (n) => `${n} newborn visits added to follow-ups.`,
        followUpTitle: (d) => `Newborn home visit (HBNC) – day ${d}`,
        futureDateError: "Delivery date must be today or earlier.",
        guidanceNote: "Date planning only – no medical advice. Confirm the schedule with your ANM.",
      },
      ui: {
        greetMorning: "Good morning",
        greetAfternoon: "Good afternoon",
        greetEvening: "Good evening",
        heroDue: (n) => (n === 1 ? "1 home to visit today" : `${n} homes to visit today`),
        heroAllClear: "Everything for today is done – well done!",
        heroSpeak: "Start a visit by voice",
        heroSpeakSub: "Tap the mic and speak in your language",
        progressCaption: "done today",
        agendaTitle: "Today's agenda",
        agendaEmpty: "No visits scheduled for today.",
        newVisitShort: "New visit",
        todayLabel: "Today",
        overviewTitle: "At a glance",
      },
    },
    landing: LANDING.en,
    finale: FINALE_COPY.en,
    off: OFFLINE_COPY.en,
    guide: GUIDE_COPY.en,
  },

  mr: {
    disclaimerBold: "Prototype – फक्त डेमो डेटा.",
    disclaimerRest: "हे अधिकृत सरकारी रजिस्टर नाही.",
    home: {
      greeting: "नमस्कार",
      heroLine: "आजच्या घरभेटीची माहिती बोलून नोंदवा",
      startVisit: "घरभेट सुरू करा",
      savedRegisters: "जुन्या नोंदी",
      recordSingular: "नोंद",
      recordPlural: "नोंदी",
      howItWorks: "हे कसे चालते",
      step1Title: "१. बोला",
      step1Desc: "भेटीची माहिती सांगा",
      step2Title: "२. विचारा",
      step2Desc: "राहिलेली माहिती विचारली जाईल",
      step3Title: "३. नक्की करा",
      step3Desc: "तपासून जतन करा",
      privacyLink: "गोपनीयता आणि मर्यादा",
      chooseLangTitle: "भाषा निवडा",
      langNote: "भाषा आणि उच्चारानुसार ओळख बदलू शकते.",
      privacyTitle: "गोपनीयता आणि मर्यादा",
      privacyPoints: [
        "नोंदी या फोनच्या ब्राउझरमध्ये जतन होतात. तुम्ही साइन इन केले तरच त्या क्लाउडमध्ये जातात.",
        "Chrome मध्ये आवाज ओळखण्यासाठी इंटरनेट आवश्यक आहे.",
        "भाषा आणि आवाजाच्या स्पष्टतेनुसार अचूकता बदलू शकते.",
        "सर्व मांडण्या फक्त उदाहरणासाठी आहेत आणि कोणत्याही सरकारी प्रणालीशी जोडलेल्या नाहीत.",
        "हा एक प्रोटोटाइप आहे – कृपया खरा आरोग्य डेटा भरू नका.",
      ],
      gotIt: "समजले",
    },
    stepper: {
      bolo: "बोला",
      poocho: "विचारा",
      pakkiKaro: "नक्की करा",
    },
    visit: {
      headerTitle: "नवीन भेट",
      step1Title: "भेटीबद्दल सांगा",
      step1Hint: "उदाहरण: 'आज सुनीताच्या घरी गेले, सातवा महिना…'",
      tryExample: "उदाहरण पहा (डेमो) →",
      typeInstead: "टाइप करा",
      transcriptLabel: "तुमची माहिती",
      transcriptPlaceholder: "तुमचे बोललेले किंवा टाइप केलेले शब्द येथे दिसतील",
      simulatedChip: "Simulated",
      simulatedBanner: "Simulated demo narration – खरा आवाज नाही",
      micUnavailable: "व्हॉइस इनपुट उपलब्ध नाही",
      micListening: "ऐकत आहे… बोलत राहा",
      micRetry: "पुन्हा बोलण्यासाठी दाबा",
      micIdle: "बोलण्यासाठी माइक दाबा",
      clear: "पुसा",
      continueBtn: "पुढे जा",
      demoSheetTitle: "डेमो उदाहरणे (simulated)",
      demoSheetBanner: "Demo narrations (simulated) – खरा आवाज नाही",
      progressLabel: (a, t) => `${t} पैकी ${a} माहिती मिळाली`,
      tapToViewFields: "मिळालेली माहिती पाहण्यासाठी दाबा",
      backToEditNarration: "← मागे / माहिती बदला",
      extractedSheetTitle: "आतापर्यंत मिळालेली माहिती",
      chatPlaceholder: "उत्तर लिहा किंवा बोला…",
      proceedToConfirm: "पुढे जा / नक्की करा →",
      listeningShort: "ऐकत आहे…",
    },
    confirm: {
      title: "माहिती नक्की करा",
      subtitle: "जतन करण्यापूर्वी सर्व तपशील तपासा",
      correctionPrompt: "काही बदलायचे आहे का? बोला किंवा लिहा",
      correctionPlaceholder: "उदा. Weight 56 kilo hai",
      updateBtn: "बदला",
      theekHai: "बरोबर आहे",
      editBtn: "बदला",
      readBackBtn: "वाचून ऐका",
      readingBack: "वाचत आहे…",
      saveBtn: "बरोबर आहे, जतन करा",
      backToChat: "← मागे / चॅटवर जा",
      blockingName: "कृपया आधी महिलेचे नाव नोंदवा",
      blockingNextVisit: "कृपया पुढील भेटीची तारीख नक्की करा",
      blockingVisitDate: "कृपया आजची तारीख नक्की करा",
      groups: {
        pehchaan: { title: "ओळख", subtitle: "नाव आणि तारीख" },
        garbhavastha: { title: "गर्भावस्था", subtitle: "तपासणी आणि गोळ्या" },
        agliVisit: { title: "पुढील भेट", subtitle: "पुढची तारीख" },
      },
    },
    registers: {
      headerTitle: "जुन्या नोंदी",
      totalRecords: (n) => `एकूण नोंदी: ${n}`,
      newVisit: "+ नवीन भेट",
      loading: "नोंदी लोड होत आहेत…",
      emptyTitle: "अजून कोणतीही नोंद नाही",
      emptySubtitle: "पहिली घरभेट सुरू करण्यासाठी खाली दाबा",
      firstVisitBtn: "पहिली भेट सुरू करा",
      visitLabel: "भेट",
      nextVisitLabel: "पुढील भेट",
      detailTitle: "नोंद तपशील",
      notFoundTitle: "नोंद सापडली नाही",
      notFoundSubtitle: "ही नोंद हटवली गेली असावी.",
      allRecordsBtn: "← सर्व नोंदी पहा",
      savedTitle: "नोंद जतन झाली",
      bothGenerated: (id) => `दोन्ही दृश्ये नोंद #${id} मधून तयार झाली आहेत`,
      registerTab: "रजिस्टर दृश्य",
      digitalTab: "डिजिटल नोंद",
      printBtn: "प्रिंट",
      deleteBtn: "हटवा",
      deleteConfirmTitle: "नोंद हटवायची का?",
      deleteConfirmBody: "ही नोंद या डिव्हाइसवरून कायमची काढली जाईल.",
      deleteYes: "हो, हटवा",
      cancel: "रद्द करा",
      registerViewTitle: "रजिस्टर दृश्य",
      registerCaption: "उदाहरण मांडणी – हे अधिकृत सरकारी रजिस्टर नाही",
      digitalViewTitle: "डिजिटल नोंद",
      digitalCaption: "उदाहरण डिजिटल नोंद – कोणत्याही सरकारी प्रणालीशी जोडलेली नाही",
      jsonPreview: "JSON पूर्वावलोकन (read-only)",
      copyJson: "JSON कॉपी करा",
      copiedJson: "JSON कॉपी झाले!",
      heardLabel: "ऐकलेले:",
    },
    fields: {
      woman_name: "महिलेचे नाव",
      pregnancy_month: "गर्भाचा महिना",
      weight_kg: "वजन (kg)",
      iron_given: "लोह गोळ्या",
      hemoglobin: "हिमोग्लोबिन (Hb)",
      next_visit: "पुढील भेट",
      blood_pressure: "रक्तदाब (BP)",
      visit_date: "भेटीची तारीख",
    },
    statuses: {
      confirmed: "नक्की",
      extracted: "मिळाले",
      assumed: "अंदाजे",
      needs_check: "तपासा",
      not_recorded: "नोंद नाही",
      missing: "बाकी",
    },
    values: {
      yes: "होय",
      no: "नाही",
      notChecked: "तपासणी नाही",
    },
    nav: {
      tagline: "आवाजातून घरभेटीची नोंद",
      home: "मुख्यपृष्ठ",
      households: "कुटुंबे",
      visits: "भेट",
      followups: "पाठपुरावा",
      register: "रजिस्टर",
      userLabel: "आशा वापरकर्ता",
      searchPlaceholder: "कुटुंब किंवा नाव शोधा...",
    },
    dashboard: {
      welcome: "नमस्कार",
      subtitle: "आजच्या घरभेटींची नोंद सुरू ठेवा.",
      startTitle: "नवीन भेट सुरू करा",
      startSubtitle: "घरभेटीबद्दल बोलून नोंद तयार करा",
      statHouseholds: "एकूण कुटुंबे",
      statVisitsWeek: "या आठवड्यातील भेटी",
      statFollowups: "बाकी पाठपुरावा",
      todayFollowups: "आजचा पाठपुरावा",
      recentVisits: "अलीकडील भेटी",
      viewAll: "सर्व पहा",
      noFollowups: "सध्या कोणताही बाकी पाठपुरावा नाही.",
      noMatchingFollowups: "जुळणारा पाठपुरावा सापडला नाही.",
      noVisits: "अजून कोणतीही भेट नोंदवली नाही.",
      noMatchingVisits: "जुळणारी भेट सापडली नाही.",
      startFirstVisit: "पहिली भेट सुरू करा",
      completedBadge: "नक्की",
      demoBadge: "डेमो",
      dueToday: "आज",
      dueTomorrow: "उद्या",
      overdue: "मुदत उलटली",
      noDate: "तारीख नाही",
      duePrefix: "तारीख:",
      footerNote: "Prototype – डेमो डेटा · हे सरकारी रजिस्टर नाही · फक्त या डिव्हाइसवर जतन होते",
      privacyDeleteBtn: "गोपनीयता, मर्यादा आणि डेटा हटवा",
    },
    households: {
      title: "कुटुंबे",
      searchPlaceholder: "कुटुंब किंवा गाव शोधा...",
      newVisit: "+ नवीन भेट",
      showingCount: (s, t) => `${t} पैकी ${s} कुटुंबे`,
      emptyTitle: "अजून कोणतेही कुटुंब नाही",
      emptySearchTitle: "कोणतेही कुटुंब सापडले नाही",
      emptySubtitle: "पहिली भेट नोंदवल्यास कुटुंबाची माहिती आपोआप तयार होईल.",
      emptySearchSubtitle: "वेगळे नाव टाइप करून शोधा.",
      startFirstVisit: "पहिली भेट सुरू करा",
      visitsCount: (n) => `${n} ${n === 1 ? "भेट" : "भेटी"}`,
      lastPrefix: "शेवटची:",
      pendingBadge: (n) => `${n} बाकी`,
      tabOverview: "माहिती",
      tabHistory: (n) => `भेटी (${n})`,
      tabFollowups: (n) => `पाठपुरावा (${n})`,
      prevVisitTitle: "मागील नक्की भेट",
      noPrevVisit: "या कुटुंबासाठी अजून कोणतीही मागील भेट नोंदवलेली नाही.",
      viewFullRecord: "पूर्ण नोंद पहा",
      notFoundTitle: "कुटुंब सापडले नाही",
      notFoundSubtitle: "ही माहिती कदाचित काढली गेली असावी.",
      allHouseholdsBtn: "सर्व कुटुंबे पहा",
      startVisitBtn: "भेट सुरू करा",
    },
    followups: {
      title: "पाठपुरावा",
      tabPending: (n) => `बाकी (${n})`,
      tabAll: "सर्व",
      tabCompleted: "पूर्ण",
      emptyPendingTitle: "कोणताही बाकी पाठपुरावा नाही",
      emptyPendingSub: "सर्व कामे पूर्ण झाली आहेत.",
      emptyAllTitle: "सध्या काहीही नाही",
      emptyAllSub: "भेट जतन केल्यावर पाठपुरावा येथे दिसेल.",
      colHousehold: "कुटुंब",
      colAction: "कामे / पाठपुरावा",
      colDueDate: "तारीख",
      colStatus: "स्थिती",
      colManage: "कृती",
      markDone: "पूर्ण झाले",
      doneBadge: "पूर्ण",
    },
    registerList: {
      title: "रजिस्टर आणि भेटी",
      searchPlaceholder: "नाव, तारीख किंवा शब्द शोधा...",
      filterAll: (n) => `सर्व (${n})`,
      filterRecent: "मागील ७ दिवस",
      filterReal: "लाइव्ह / टाइप",
      filterSimulated: "डेमो / Simulated",
      showing: (n) => `${n} नोंदी दिसत आहेत`,
      emptyMatchTitle: "नोंद सापडली नाही",
      emptyMatchSub: "शोध किंवा फिल्टर बदलून पहा.",
      colBeneficiary: "महिलेचे नाव",
      colVisitDate: "भेट तारीख",
      colMonth: "महिना",
      colWeight: "वजन",
      colIron: "लोह गोळ्या",
      colNextVisit: "पुढील भेट",
      colSource: "पद्धत",
      colAction: "कृती",
      openBtn: "पहा",
    },
    visitExtra: {
      privacyBtn: "गोपनीयता",
      householdLabel: "कुटुंब / महिला निवडा",
      householdHint: "आधीचे कुटुंब निवडा किंवा बोलताना नाव सांगा.",
      addHouseholdBtn: "+ नवीन कुटुंब",
      cancelBtn: "रद्द करा",
      addBtn: "जोडा",
      newHouseholdPlaceholder: "महिलेचे किंवा कुटुंबाचे नाव लिहा...",
      autoDetectOption: "आवाजातून ओळखा / नवीन कुटुंब",
      replayBtn: "डेमो चालवा (simulated)",
      replayingBtn: "डेमो चालू आहे...",
      openFromLastTitle: "मागील भेटीतील बाकी कामे",
      bandKareinHeading: "पूर्ण झालेला पाठपुरावा – बंद करायचा का?",
      bandKareinBadge: "बंद करा?",
      liveTranscriptTitle: "लाइव्ह शब्द",
      editTextBtn: "बदला",
      doneEditingBtn: "बरोबर",
      liveRecordTitle: "लाइव्ह नोंद",
      tentativeLabel: "ऐकत आहे...",
      editFieldLabel: "बदला",
      correctionsLabel: "दुरुस्त्या",
      noFieldsYet: "बोलणे सुरू करा – माहिती येथे आपोआप भरेल.",
      prevVisitPrefix: "मागील नक्की भेट",
      pendingFollowupsPrefix: (n) => `बाकी पाठपुरावा (${n})`,
      completedChip: "पूर्ण",
      notDoneChip: "नाही झाले",
    },
    privacy: {
      title: "गोपनीयता, मर्यादा आणि डेटा",
      deleteAllBtn: "सर्व डेटा हटवा",
      closeBtn: "बंद करा",
      confirmPrompt: "तुम्हाला खात्री आहे का? या डिव्हाइसवरील सर्व भेटी, कुटुंबे आणि पाठपुरावा कायमचा हटवला जाईल.",
      confirmYesBtn: "होय, सर्व डेटा हटवा",
      cancelBtn: "रद्द करा",
      deletedBanner: "या डिव्हाइसवरील सर्व भेटी, कुटुंबे आणि पाठपुरावा हटवला गेला आहे.",
    },
    ops: {
      navDueList: "देय यादी",
      navData: "बॅकअप",
      offlineBanner: "इंटरनेट नाही – ॲप चालू राहील. भेट टाइप करून जतन करू शकता.",
      offlineMicNote: "आवाजासाठी इंटरनेट लागते. आत्ता लिहून नोंद करा.",
      backOnline: "इंटरनेट परत आले.",
      saveFailed: "भेट जतन झाली नाही – फोनची जागा भरली असेल. मसुदा सुरक्षित आहे; जागा मोकळी करून पुन्हा 'जतन' दाबा.",
      backup: {
        title: "बॅकअप आणि पुनर्संचय",
        intro: "सर्व डेटा फक्त या फोनवर आहे. फोन हरवल्यास किंवा ब्राउझर डेटा साफ झाल्यास तो जाईल – बॅकअप फाइल सुरक्षित ठेवा (WhatsApp वर स्वतःला पाठवा किंवा Drive मध्ये).",
        lastBackup: (when) => `मागील बॅकअप: ${when}`,
        neverBackedUp: "अजून बॅकअप घेतलेला नाही.",
        unbacked: (n) => `${n} भेटींचा बॅकअप बाकी आहे.`,
        downloadBtn: "बॅकअप फाइल डाउनलोड करा",
        shareBtn: "बॅकअप पाठवा (WhatsApp / Drive)",
        restoreTitle: "बॅकअपमधून परत आणा",
        restoreHint: "नवीन फोनवर जुनी बॅकअप फाइल निवडा.",
        chooseFileBtn: "बॅकअप फाइल निवडा",
        modeMerge: "जोडा (या फोनचा डेटाही राहील)",
        modeReplace: "बदला (या फोनचा डेटा काढून फक्त फाइलचा डेटा)",
        replaceWarning: "लक्ष द्या: फाइलमध्ये नसलेला या फोनवरील डेटा काढला जाईल.",
        previewLine: (r, h, f) => `फाइलमध्ये: ${r} भेटी, ${h} कुटुंबे, ${f} पाठपुरावा`,
        skippedLine: (n) => `${n} खराब नोंदी वगळल्या जातील.`,
        restoreBtn: "पुनर्संचय करा",
        cancelBtn: "रद्द करा",
        restoredLine: (r, h, f) => `पुनर्संचय झाला – आता ${r} भेटी, ${h} कुटुंबे, ${f} पाठपुरावा.`,
        errInvalidJson: "ही फाइल वाचता आली नाही. योग्य बॅकअप फाइल निवडा.",
        errWrongFormat: "ही ASHA Saathi ची बॅकअप फाइल नाही.",
        errNewerVersion: "हा बॅकअप ॲपच्या नवीन आवृत्तीचा आहे. आधी ॲप अपडेट करा.",
        errWrite: "फोनची जागा भरली आहे – पुनर्संचय झाला नाही. जुना डेटा तसाच आहे.",
        reminderTitle: "बॅकअप घ्या",
        reminderBody: (n) => `${n} भेटी फक्त या फोनवर आहेत. एका टॅपमध्ये बॅकअप घ्या.`,
        reminderBtn: "बॅकअप घ्या",
        storageProtected: "ब्राउझरला हा डेटा न पुसण्यास सांगितले आहे (persistent storage चालू).",
        storageNotProtected: "जागा कमी झाल्यास ब्राउझर डेटा पुसू शकतो – ॲप होम स्क्रीनवर इन्स्टॉल करा आणि बॅकअप ठेवा.",
      },
      due: {
        title: "देय यादी – आज कोणाच्या घरी जायचे",
        subtitle: "पाठपुरावा, पुढील भेटीच्या तारखा आणि नवजात भेटींमधून आपोआप तयार यादी.",
        tabToday: (n) => `आज + थकलेले (${n})`,
        tabWeek: (n) => `या आठवड्यात (${n})`,
        tabAll: (n) => `सर्व (${n})`,
        bucketOverdue: "वेळ उलटली",
        bucketToday: "आज",
        bucketWeek: "या आठवड्यात",
        bucketLater: "नंतर",
        bucketNoDate: "तारीख नाही",
        kindFollowup: "पाठपुरावा",
        kindNextVisit: "ठरलेली पुढील भेट",
        kindHbnc: (d) => `नवजात भेट – दिवस ${d}`,
        kindNoRecentVisit: (d) => `${d}+ दिवसांत भेट नाही`,
        lastVisit: (d) => `मागील भेट: ${d}`,
        noVillage: "गाव नोंदवलेले नाही",
        emptyTitle: "काहीही देय नाही",
        emptySub: "या कालावधीसाठी कोणताही पाठपुरावा किंवा ठरलेली भेट नाही.",
        printBtn: "प्रिंट / PDF",
        readAloudBtn: "ऐकवा",
        stopReadingBtn: "थांबवा",
        readAloudIntro: (n) => `आज ${n} घरी जायचे आहे.`,
        startVisitBtn: "भेट सुरू",
        markDoneBtn: "झाले",
        printTitle: (m) => `देय यादी – ${m}`,
        printNote: "या डिव्हाइसवरील नोंदींतून तयार. अधिकृत नमुना नाही – फक्त नियोजनासाठी.",
        colNo: "क्र.",
        colName: "नाव",
        colVillage: "गाव",
        colReason: "कारण",
        colDue: "तारीख",
        colDone: "झाले ✓",
        dashboardCard: (today, overdue) => `आज ${today} भेटी · ${overdue} थकलेल्या`,
        dashboardCta: "देय यादी पहा",
      },
      hbnc: {
        title: "प्रसूती आणि नवजात भेटी (HBNC)",
        intro: "प्रसूतीची तारीख नोंदवा – नवजात गृहभेटी आपोआप पाठपुराव्यात जोडल्या जातील.",
        deliveryDate: "प्रसूतीची तारीख",
        place: "प्रसूती कुठे झाली",
        placeInstitutional: "रुग्णालय / संस्था",
        placeHome: "घरी",
        previewTitle: "जोडल्या जाणाऱ्या भेटी",
        dayLabel: (d) => `दिवस ${d}`,
        skippedNote: (n) => `${n} भेटींची तारीख ७ दिवसांपेक्षा जास्त उलटली आहे – त्या जोडल्या जाणार नाहीत.`,
        scheduleBtn: "भेटी जोडा",
        recordBtn: "प्रसूती नोंदवा",
        cancelBtn: "रद्द करा",
        recordedLine: (d, p) => `प्रसूती: ${d} (${p})`,
        createdLine: (n) => `${n} नवजात भेटी पाठपुराव्यात जोडल्या.`,
        followUpTitle: (d) => `नवजात गृहभेट (HBNC) – दिवस ${d}`,
        futureDateError: "प्रसूतीची तारीख आज किंवा त्यापूर्वीची असावी.",
        guidanceNote: "फक्त तारखांचे नियोजन – कोणताही वैद्यकीय सल्ला नाही. वेळापत्रक आपल्या ANM कडून निश्चित करा.",
      },
      ui: {
        greetMorning: "सुप्रभात",
        greetAfternoon: "नमस्कार",
        greetEvening: "शुभ संध्या",
        heroDue: (n) => `आज ${n} घरी जायचे आहे`,
        heroAllClear: "आजची सर्व कामे पूर्ण – छान!",
        heroSpeak: "बोलून नवीन भेट",
        heroSpeakSub: "माइक दाबा आणि आपल्या भाषेत बोला",
        progressCaption: "आज पूर्ण",
        agendaTitle: "आजचा अजेंडा",
        agendaEmpty: "आज कोणतीही भेट ठरलेली नाही.",
        newVisitShort: "नवीन भेट",
        todayLabel: "आज",
        overviewTitle: "एका नजरेत",
      },
    },
    landing: LANDING.mr,
    finale: FINALE_COPY.mr,
    off: OFFLINE_COPY.mr,
    guide: GUIDE_COPY.mr,
  },
} satisfies Record<"hi" | "en" | "mr", Translations>;

export const TRANSLATIONS: Record<AppLang, Translations> = {
  ...TRANSLATIONS_BASE,
  kn: {
    ...TRANSLATIONS_BASE.en,
    disclaimerBold: "ಮಾದರಿ — ಪ್ರದರ್ಶನಕ್ಕಾಗಿ ಮಾತ್ರ.",
    disclaimerRest: "ಅಧಿಕೃತ ಸರ್ಕಾರಿ ನೋಂದಣಿಯಲ್ಲ.",
    home: {
      ...TRANSLATIONS_BASE.en.home,
      greeting: "ನಮಸ್ಕಾರ",
      heroLine: "ನಿಮ್ಮ ಮನೆ ಭೇಟಿಯ ವಿವರವನ್ನು ಮಾತನಾಡಿ — ನಾವು ರಿಜಿಸ್ಟರ್ ತುಂಬುತ್ತೇವೆ",
      startVisit: "ಮನೆ ಭೇಟಿ ಪ್ರಾರಂಭಿಸಿ",
      savedRegisters: "ಉಳಿಸಿದ ರಿಜಿಸ್ಟರ್‌ಗಳು",
      recordSingular: "ದಾಖಲೆ",
      recordPlural: "ದಾಖಲೆಗಳು",
      howItWorks: "ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ",
      step1Title: "ಮಾತನಾಡಿ",
      step1Desc: "ಮೈಕ್ ಒತ್ತಿ ಭೇಟಿಯ ವಿವರ ಹೇಳಿ",
      step2Title: "ಪರಿಶೀಲಿಸಿ",
      step2Desc: "ತಪ್ಪಿದ ಅಥವಾ ಅಸ್ಪಷ್ಟ ವಿವರಗಳಿಗೆ ಉತ್ತರಿಸಿ",
      step3Title: "ಖಚಿತಪಡಿಸಿ",
      step3Desc: "ಪರಿಶೀಲಿಸಿ ಉಳಿಸಿ",
      privacyLink: "ಗೌಪ್ಯತೆ ಮತ್ತು ಮಿತಿಗಳು",
      chooseLangTitle: "ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ",
    },
    dashboard: {
      ...TRANSLATIONS_BASE.en.dashboard,
      welcome: "ನಮಸ್ಕಾರ, ಆಶಾ ಕಾರ್ಯಕರ್ತೆ",
      subtitle: "ಕುಟುಂಬ ನಿರಂತರತೆ ಮತ್ತು ಇಂದಿನ ಕೆಲಸ",
      startTitle: "ಭೇಟಿ ಪ್ರಾರಂಭಿಸಿ",
      statHouseholds: "ಕುಟುಂಬಗಳು",
      statVisitsWeek: "ಈ ವಾರದ ಭೇಟಿಗಳು",
      statFollowups: "ಬಾಕಿ ಫಾಲೋ-ಅಪ್",
      todayFollowups: "ಇಂದಿನ ಫಾಲೋ-ಅಪ್",
      recentVisits: "ಇತ್ತೀಚಿನ ಭೇಟಿಗಳು",
      viewAll: "ಎಲ್ಲಾ ನೋಡಿ",
      dueToday: "ಇಂದು ಬಾಕಿ",
      dueTomorrow: "ನಾಳೆ ಬಾಕಿ",
      overdue: "ಮೀರಿದ ದಿನಾಂಕ",
    },
    nav: {
      ...TRANSLATIONS_BASE.en.nav,
      home: "ಮುಖಪುಟ",
      households: "ಕುಟುಂಬಗಳು",
      visits: "ಧ್ವನಿ",
      followups: "ಫಾಲೋ-ಅಪ್",
      register: "ರಿಜಿಸ್ಟರ್",
    },
    landing: LANDING.kn,
    finale: FINALE_COPY.kn,
    off: OFFLINE_COPY.kn,
    guide: GUIDE_COPY.kn,
  },
  hinglish: {
    ...TRANSLATIONS_BASE.hi,
    landing: LANDING.hinglish,
    finale: FINALE_COPY.hinglish,
    off: OFFLINE_COPY.hinglish,
    guide: GUIDE_COPY.hinglish,
  },
};

export function getTranslations(lang: AppLang): Translations {
  if (lang === "kn") return kannadaCopy(TRANSLATIONS.kn);
  return lang === "hi" ? hindiCopy(TRANSLATIONS.hi) : TRANSLATIONS[lang] ?? TRANSLATIONS.hinglish;
}

