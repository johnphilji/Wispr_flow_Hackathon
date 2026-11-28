/**
 * i18n.ts – Complete UI translations for Hinglish ("hi"), English ("en"), and Marathi ("mr").
 * Keeps all UI text strictly in the selected language.
 */

"use client";

import { useEffect, useState } from "react";
import { getLang, setLang, type AppLang } from "./lang";
import type { FieldKey, Status } from "./types";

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
}

export const TRANSLATIONS: Record<AppLang, Translations> = {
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
        "Records sirf is phone/browser ke localStorage me save hote hain.",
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
      progressLabel: (a, t) => `${a} of ${t} pata chal gaya`,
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
        "Records are saved only on this device in browser localStorage.",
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
      correctionPlaceholder: "e.g. Weight 56 kilo hai",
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
        "नोंदी फक्त या डिव्हाइसवर ब्राउझरच्या localStorage मध्ये जतन केल्या जातात.",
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
  },
};

export function getTranslations(lang: AppLang): Translations {
  return TRANSLATIONS[lang] ?? TRANSLATIONS.hi;
}

