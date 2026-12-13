/** guideCopy.ts – What the Voice Guide says and shows, in Hinglish, English and Marathi (`t.guide`). */

import type { AppLang } from "../lang";

export type GuidePhase =
  | "idle"
  | "greeting"
  | "listening"
  | "processing"
  | "clarification_required"
  | "confirming"
  | "executing"
  | "speaking"
  | "paused"
  | "error";

export interface GuideCopy {
  title: string;
  open: string;
  close: string;
  phase: Record<GuidePhase, string>;
  heard: string;
  pause: string;
  resume: string;
  stopListening: string;
  repeat: string;
  typeHere: string;
  send: string;
  examplesTitle: string;
  examples: string[];
  yes: string;
  no: string;
  greeting: string;
  help: string;
  notUnderstood: string;
  nothingHeard: string;
  paused: string;
  cancelled: string;
  found: (name: string) => string;
  foundNoVisit: (name: string) => string;
  which: (names: string[]) => string;
  /** Asked again when the name did not settle it. */
  whichNumber: (names: string[]) => string;
  didYouMean: (name: string) => string;
  notFound: (name: string) => string;
  whichHousehold: string;
  previous: (name: string, date: string) => string;
  previousOpen: (titles: string[]) => string;
  noPrevious: (name: string) => string;
  startAsk: string;
  beginSpeaking: string;
  otherDraft: (name: string) => string;
  otherDraftUnnamed: string;
  today: (n: number, overdue: number) => string;
  overdue: (n: number) => string;
  week: (n: number) => string;
  opening: (what: string) => string;
  goingBack: string;
  pages: Record<
    | "dashboard"
    | "followups"
    | "due"
    | "households"
    | "registers"
    | "data"
    | "programmes"
    | "referrals"
    | "community"
    | "worklog"
    | "sos"
    | "more"
    | "verify-queue"
    | "member",
    string
  >;
  newName: string;
  newVillage: (name: string) => string;
  newExists: (name: string) => string;
  newConfirm: (name: string, village: string) => string;
  newCreated: (name: string) => string;
  notSaved: string;
  saveAsk: string;
  saving: string;
  saveNothing: string;
  reviewFirst: string;
  discardAsk: string;
  discarded: string;
  endVisit: string;
  noVisitOpen: string;
  changeAsk: string;
  changeNowhere: string;
  noDestructive: string;
  noGovernment: string;
  yesNoAgain: string;
}

const GUIDE_BASE = {
  hi: {
    title: "Voice Guide",
    open: "Voice Guide kholein",
    close: "Band karein",
    phase: {
      idle: "Taiyaar",
      greeting: "Namaste",
      listening: "Sun rahi hoon…",
      processing: "Samajh rahi hoon…",
      clarification_required: "Kaunsa? Boliye…",
      confirming: "Haan ya nahi boliye…",
      executing: "Kar rahi hoon…",
      speaking: "Bol rahi hoon…",
      paused: "Ruki hui hoon",
      error: "Awaaz nahi aa rahi",
    },
    heard: "Suna",
    pause: "Rukein",
    resume: "Boliye",
    stopListening: "Sunna band karein",
    repeat: "Dobara bolo",
    typeHere: "Ya yahan likhein",
    send: "Bhejein",
    examplesTitle: "Aise bol sakti hain",
    examples: ["Mera schedule batao", "Sabse pehle kahan jana hai", "Sunita ka ghar kholo", "Visit shuru karo", "Offline mode chalu karo"],
    yes: "Haan",
    no: "Nahi",
    greeting: "Namaste! Aaj aap kya karna chahti hain?",
    help: "Aap bol sakti hain: aaj ke pending kaam batao, Sunita ka ghar kholo, pichhli visit batao, visit shuru karo, teekakaran kholo, navjat ka checkup, ya naya ghar shuru karo.",
    notUnderstood: "Yeh samajh nahi aaya. Jaise boliye: aaj ke pending kaam batao, ya Sunita ka ghar kholo.",
    nothingHeard: "Kuch sunai nahi diya. Mic dabakar boliye, ya likhiye.",
    paused: "Theek hai, ruk gayi.",
    cancelled: "Theek hai, kuch nahi kiya.",
    found: (n) => `${n} ka ghar mila. Kya pichhli visit ki jaankari sunni hai?`,
    foundNoVisit: (n) => `${n} ka ghar mila. Abhi koi visit nahi hai. Visit shuru karein?`,
    which: (n) => `Kaunsa ghar? ${n.join(", ya ")}?`,
    whichNumber: (n) => `Is naam ke ${n.length} ghar hain. ${n.map((x, i) => `${i + 1}: ${x}.`).join(" ")} Pehla, doosra, aise boliye.`,
    didYouMean: (n) => `Kya aap ${n} keh rahi hain?`,
    notFound: (n) => `${n} naam ka ghar nahi mila. Naya banana ho to boliye: naya ghar shuru karo.`,
    whichHousehold: "Kiske ghar? Naam boliye.",
    previous: (n, d) => `${n}, pichhli visit ${d}.`,
    previousOpen: (x) => `Baaki kaam: ${x.join(", ")}.`,
    noPrevious: (n) => `${n} ki koi pichhli visit nahi hai.`,
    startAsk: "Visit shuru karein?",
    beginSpeaking: "Bolna shuru kijiye.",
    otherDraft: (n) => `${n} ki ek adhoori visit hai. Nayi shuru karne par adhoori hat jayegi. Nayi shuru karein?`,
    otherDraftUnnamed: "Ek adhoori visit hai. Nayi shuru karne par adhoori hat jayegi. Nayi shuru karein?",
    today: (n, o) =>
      `${n === 0 ? "Aaj koi kaam baaki nahi hai." : `Aaj ${n} kaam ${n === 1 ? "hai" : "hain"}.`}${o > 0 ? ` ${o} ${o === 1 ? "purana kaam bhi baaki hai" : "purane kaam bhi baaki hain"}.` : ""}`,
    overdue: (n) => (n === 0 ? "Koi purana kaam baaki nahi hai." : n === 1 ? "1 purana kaam baaki hai." : `${n} purane kaam baaki hain.`),
    week: (n) => (n === 0 ? "Is hafte koi kaam nahi hai." : `Is hafte ${n} kaam ${n === 1 ? "hai" : "hain"}.`),
    opening: (w) => `${w} khol rahi hoon.`,
    goingBack: "Wapas ja rahi hoon.",
    pages: {
      dashboard: "Dashboard",
      followups: "Follow-ups",
      due: "Kaam ki list",
      households: "Households",
      registers: "Register",
      data: "Backup aur cloud",
      programmes: "Swasthya programmes",
      referrals: "Referrals",
      community: "Samudayik karyakram",
      worklog: "ASHA Diary aur yojna",
      sos: "emergency aur madad",
      more: "Aur sevaein",
      "verify-queue": "naam ki jaanch",
      member: "naya sadasya",
    },
    newName: "Naye ghar ka naam boliye.",
    newVillage: (n) => `${n}. Gaon ya mohalla kaunsa hai? Nahi batana ho to boliye: chhod do.`,
    newExists: (n) => `${n} naam ka ghar pehle se hai. Wahi kholein? Nahi bolenge to naya banega.`,
    newConfirm: (n, v) => `Naya ghar: ${n}${v ? `, ${v}` : ""}. Bana dein?`,
    newCreated: (n) => `${n} ka ghar ban gaya. Visit shuru karein?`,
    notSaved: "Save nahi hua. Screen par likhi wajah dekhein.",
    saveAsk: "Screen par jo likha hai, sab sahi hai? Visit save karein?",
    saving: "Save kar rahi hoon.",
    saveNothing: "Yahan save karne ko kuch nahi hai.",
    reviewFirst: "Pehle jaankari check karte hain.",
    discardAsk: "Adhoori visit mita dein? Yeh wapas nahi aayegi.",
    discarded: "Adhoori visit mita di.",
    endVisit: "Yeh visit abhi save nahi hui hai. Adhoori yahin rahegi. Dashboard par jaayein?",
    noVisitOpen: "Abhi koi visit khuli nahi hai.",
    changeAsk: "Kya badalna hai? Jaise boliye: wajan 56 kilo.",
    changeNowhere: "Yahan badalne ko kuch nahi hai. Record kholkar Edit dabayein.",
    noDestructive: "Mitana, backup wapas lana ya kai kaam ek saath band karna awaaz se nahi hota. Screen par karein.",
    noGovernment: "Yeh app kisi sarkari system se judi nahi hai, isliye wahan kuch nahi bhej sakti.",
    yesNoAgain: "Haan ya nahi boliye.",
  },
  en: {
    title: "Voice Guide",
    open: "Open Voice Guide",
    close: "Close",
    phase: {
      idle: "Ready",
      greeting: "Hello",
      listening: "Listening…",
      processing: "Working it out…",
      clarification_required: "Which one? Please say…",
      confirming: "Please say yes or no…",
      executing: "Doing it…",
      speaking: "Speaking…",
      paused: "Paused",
      error: "I cannot hear you",
    },
    heard: "Heard",
    pause: "Pause",
    resume: "Speak",
    stopListening: "Stop listening",
    repeat: "Say it again",
    typeHere: "Or type here",
    send: "Send",
    examplesTitle: "You can say",
    examples: ["Read my schedule", "Open high risk patients", "Start Sunita's checkup", "Offline mode on"],
    yes: "Yes",
    no: "No",
    greeting: "Hello! What would you like to do today?",
    help: "You can say: what is due today, open Sunita's house, previous visit, start visit, or new household.",
    notUnderstood: "I did not understand. For example, say: what is due today, or open Sunita's house.",
    nothingHeard: "I did not hear anything. Tap the mic and speak, or type.",
    paused: "Okay, paused.",
    cancelled: "Okay, nothing was done.",
    found: (n) => `Found ${n}. Would you like to hear the previous visit?`,
    foundNoVisit: (n) => `Found ${n}. There is no visit yet. Start a visit?`,
    which: (n) => `Which household? ${n.join(", or ")}?`,
    whichNumber: (n) => `${n.length} homes have that name. ${n.map((x, i) => `${i + 1}: ${x}.`).join(" ")} Say first, second and so on.`,
    didYouMean: (n) => `Did you mean ${n}?`,
    notFound: (n) => `There is no household called ${n}. To add one, say: new household.`,
    whichHousehold: "Whose household? Please say the name.",
    previous: (n, d) => `${n}, previous visit ${d}.`,
    previousOpen: (x) => `Still open: ${x.join(", ")}.`,
    noPrevious: (n) => `${n} has no previous visit.`,
    startAsk: "Start a visit?",
    beginSpeaking: "Please start speaking.",
    otherDraft: (n) => `There is an unfinished visit for ${n}. Starting a new one removes it. Start a new one?`,
    otherDraftUnnamed: "There is an unfinished visit. Starting a new one removes it. Start a new one?",
    today: (n, o) =>
      `${n === 0 ? "Nothing is due today." : `${n} due today.`}${o > 0 ? ` ${o} overdue as well.` : ""}`,
    overdue: (n) => (n === 0 ? "Nothing is overdue." : `${n} overdue.`),
    week: (n) => (n === 0 ? "Nothing is due this week." : `${n} due this week.`),
    opening: (w) => `Opening ${w}.`,
    goingBack: "Going back.",
    pages: {
      dashboard: "the dashboard",
      followups: "follow-ups",
      due: "the due list",
      households: "households",
      registers: "the register",
      data: "backup and cloud",
      programmes: "health programmes",
      referrals: "referrals",
      community: "community activities",
      worklog: "diary and schemes",
      sos: "emergency help",
      more: "all tools",
      "verify-queue": "the name check",
      member: "new member",
    },
    newName: "Please say the name for the new household.",
    newVillage: (n) => `${n}. Which village or area? To leave it out, say: skip.`,
    newExists: (n) => `A household called ${n} already exists. Open that one? If you say no, a new one is made.`,
    newConfirm: (n, v) => `New household: ${n}${v ? `, ${v}` : ""}. Create it?`,
    newCreated: (n) => `${n} was added. Start a visit?`,
    notSaved: "It was not saved. Please see the reason on the screen.",
    saveAsk: "Is everything on the screen correct? Save the visit?",
    saving: "Saving.",
    saveNothing: "There is nothing to save here.",
    reviewFirst: "Let us check the details first.",
    discardAsk: "Delete the unfinished visit? It cannot be brought back.",
    discarded: "The unfinished visit was deleted.",
    endVisit: "This visit is not saved yet. It stays here as a draft. Go to the dashboard?",
    noVisitOpen: "No visit is open now.",
    changeAsk: "What should change? For example, say: weight 56 kilos.",
    changeNowhere: "There is nothing to change here. Open a record and tap Edit.",
    noDestructive: "Deleting, restoring a backup or closing several tasks cannot be done by voice. Please use the screen.",
    noGovernment: "This app is not connected to any government system, so it cannot submit anything there.",
    yesNoAgain: "Please say yes or no.",
  },
  mr: {
    title: "व्हॉइस गाइड",
    open: "व्हॉइस गाइड उघडा",
    close: "बंद करा",
    phase: {
      idle: "तयार",
      greeting: "नमस्कार",
      listening: "ऐकत आहे…",
      processing: "समजून घेत आहे…",
      clarification_required: "कोणते? सांगा…",
      confirming: "हो किंवा नाही सांगा…",
      executing: "करत आहे…",
      speaking: "बोलत आहे…",
      paused: "थांबले आहे",
      error: "आवाज येत नाही",
    },
    heard: "ऐकले",
    pause: "थांबा",
    resume: "बोला",
    stopListening: "ऐकणे बंद करा",
    repeat: "पुन्हा सांगा",
    typeHere: "किंवा इथे लिहा",
    send: "पाठवा",
    examplesTitle: "असे सांगू शकता",
    examples: ["आजची कामे सांगा", "सुनीताचे घर उघडा", "भेट सुरू करा", "ऑफलाइन मोड सुरू करा"],
    yes: "हो",
    no: "नाही",
    greeting: "नमस्कार! आज तुम्हाला काय करायचे आहे?",
    help: "तुम्ही सांगू शकता: आजची कामे सांगा, सुनीताचे घर उघडा, मागची भेट सांगा, भेट सुरू करा, किंवा नवीन घर सुरू करा.",
    notUnderstood: "हे समजले नाही. उदाहरणार्थ सांगा: आजची कामे सांगा, किंवा सुनीताचे घर उघडा.",
    nothingHeard: "काही ऐकू आले नाही. माइक दाबून बोला, किंवा लिहा.",
    paused: "ठीक आहे, थांबले.",
    cancelled: "ठीक आहे, काहीही केले नाही.",
    found: (n) => `${n} यांचे घर सापडले. मागच्या भेटीची माहिती ऐकायची आहे का?`,
    foundNoVisit: (n) => `${n} यांचे घर सापडले. अजून एकही भेट नाही. भेट सुरू करायची का?`,
    which: (n) => `कोणते घर? ${n.join(", की ")}?`,
    whichNumber: (n) => `या नावाची ${n.length} घरे आहेत. ${n.map((x, i) => `${i + 1}: ${x}.`).join(" ")} पहिले, दुसरे असे बोला.`,
    didYouMean: (n) => `तुम्हाला ${n} म्हणायचे आहे का?`,
    notFound: (n) => `${n} नावाचे घर सापडले नाही. नवीन करायचे असल्यास सांगा: नवीन घर सुरू करा.`,
    whichHousehold: "कोणाचे घर? नाव सांगा.",
    previous: (n, d) => `${n}, मागची भेट ${d}.`,
    previousOpen: (x) => `बाकी कामे: ${x.join(", ")}.`,
    noPrevious: (n) => `${n} यांची मागची भेट नाही.`,
    startAsk: "भेट सुरू करायची का?",
    beginSpeaking: "बोलायला सुरुवात करा.",
    otherDraft: (n) => `${n} यांची एक अपूर्ण भेट आहे. नवीन सुरू केल्यास ती हटेल. नवीन सुरू करायची का?`,
    otherDraftUnnamed: "एक अपूर्ण भेट आहे. नवीन सुरू केल्यास ती हटेल. नवीन सुरू करायची का?",
    today: (n, o) =>
      `${n === 0 ? "आज एकही काम बाकी नाही." : `आज ${n} ${n === 1 ? "काम आहे" : "कामे आहेत"}.`}${o > 0 ? ` ${o} ${o === 1 ? "जुने कामही बाकी आहे" : "जुनी कामेही बाकी आहेत"}.` : ""}`,
    overdue: (n) => (n === 0 ? "एकही जुने काम बाकी नाही." : n === 1 ? "1 जुने काम बाकी आहे." : `${n} जुनी कामे बाकी आहेत.`),
    week: (n) => (n === 0 ? "या आठवड्यात एकही काम नाही." : `या आठवड्यात ${n} ${n === 1 ? "काम आहे" : "कामे आहेत"}.`),
    opening: (w) => `${w} उघडत आहे.`,
    goingBack: "मागे जात आहे.",
    pages: {
      dashboard: "डॅशबोर्ड",
      followups: "फॉलो-अप",
      due: "कामांची यादी",
      households: "कुटुंबे",
      registers: "रजिस्टर",
      data: "बॅकअप आणि क्लाउड",
      programmes: "आरोग्य कार्यक्रम",
      referrals: "संदर्भ (Referrals)",
      community: "सामुदायिक उपक्रम",
      worklog: "ASHA डायरी व योजना",
      sos: "आपत्कालीन मदत",
      more: "इतर सेवा",
      "verify-queue": "नावांची तपासणी",
      member: "नवीन सदस्य",
    },
    newName: "नवीन घराचे नाव सांगा.",
    newVillage: (n) => `${n}. गाव किंवा वस्ती कोणती? सांगायचे नसल्यास म्हणा: सोडा.`,
    newExists: (n) => `${n} नावाचे घर आधीच आहे. तेच उघडायचे का? नाही म्हटल्यास नवीन होईल.`,
    newConfirm: (n, v) => `नवीन घर: ${n}${v ? `, ${v}` : ""}. तयार करायचे का?`,
    newCreated: (n) => `${n} यांचे घर तयार झाले. भेट सुरू करायची का?`,
    notSaved: "जतन झाले नाही. स्क्रीनवरील कारण पाहा.",
    saveAsk: "स्क्रीनवर लिहिलेले सर्व बरोबर आहे का? भेट जतन करायची का?",
    saving: "जतन करत आहे.",
    saveNothing: "इथे जतन करण्यासारखे काही नाही.",
    reviewFirst: "आधी माहिती तपासूया.",
    discardAsk: "अपूर्ण भेट हटवायची का? ती परत येणार नाही.",
    discarded: "अपूर्ण भेट हटवली.",
    endVisit: "ही भेट अजून जतन झालेली नाही. ती इथे अपूर्ण राहील. डॅशबोर्डवर जायचे का?",
    noVisitOpen: "आता कोणतीही भेट उघडलेली नाही.",
    changeAsk: "काय बदलायचे आहे? उदाहरणार्थ सांगा: वजन 56 किलो.",
    changeNowhere: "इथे बदलण्यासारखे काही नाही. नोंद उघडून Edit दाबा.",
    noDestructive: "हटवणे, बॅकअप परत आणणे किंवा अनेक कामे एकदम बंद करणे आवाजाने होत नाही. स्क्रीनवर करा.",
    noGovernment: "हे अ‍ॅप कोणत्याही सरकारी प्रणालीशी जोडलेले नाही, त्यामुळे तिथे काही पाठवू शकत नाही.",
    yesNoAgain: "हो किंवा नाही सांगा.",
  },
  kn: {
    title: "ಧ್ವನಿ ಮಾರ್ಗದರ್ಶಿ",
    open: "ಧ್ವನಿ ಮಾರ್ಗದರ್ಶಿ ತೆರೆಯಿರಿ",
    close: "ಮುಚ್ಚಿ",
    phase: {
      idle: "ಸಿದ್ಧ",
      greeting: "ನಮಸ್ಕಾರ",
      listening: "ಕೇಳುತ್ತಿದ್ದೇನೆ…",
      processing: "ಅರ್ಥಮಾಡಿಕೊಳ್ಳುತ್ತಿದ್ದೇನೆ…",
      clarification_required: "ದಯವಿಟ್ಟು ತಿಳಿಸಿ",
      confirming: "ಖಚಿತಪಡಿಸಿ",
      executing: "ತೆರೆಯುತ್ತಿದ್ದೇನೆ…",
      speaking: "ಹೇಳುತ್ತಿದ್ದೇನೆ…",
      paused: "ವಿರಾಮ",
      error: "ದೋಷ",
    },
    heard: "ಕೇಳಿಸಿದ್ದು",
    pause: "ವಿರಾಮ",
    resume: "ಮುಂದುವರಿಸಿ",
    stopListening: "ಮೈಕ್ ನಿಲ್ಲಿಸಿ",
    repeat: "ಮತ್ತೆ ಹೇಳಿ",
    typeHere: "ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ",
    send: "ಕಳುಹಿಸಿ",
    examplesTitle: "ಹೀಗೆ ಹೇಳಬಹುದು",
    examples: [
      "ಇಂದು ನನಗೆ ಯಾವ ಕೆಲಸ ಇದೆ?",
      "ಬಾಕಿ ಇರುವ ಕೆಲಸಗಳು ತೋರಿಸಿ",
      "ಸುನೀತಾ ಅವರ ಹಿಂದಿನ ಭೇಟಿ ತೋರಿಸಿ",
      "ಹೊಸ ಕುಟುಂಬ ನೋಂದಾಯಿಸಿ",
      "ಟಿಬಿ ಫಾಲೋ-ಅಪ್ ತೋರಿಸಿ",
      "ಈ ಭೇಟಿಯನ್ನು ಉಳಿಸಿ",
    ],
    yes: "ಹೌದು",
    no: "ಇಲ್ಲ",
    greeting: "ನಮಸ್ಕಾರ! ಇಂದು ಯಾವ ಮನೆಗೆ ಭೇಟಿ ನೀಡಬೇಕು? ಕೇಳಿ ಅಥವಾ ಹೆಸರು ಹೇಳಿ.",
    help: "ನೀವು ಕೇಳಬಹುದು: ಇಂದಿನ ಕೆಲಸ ಏನು, ಸುನೀತಾ ಅವರ ಹಿಂದಿನ ಭೇಟಿ ತೋರಿಸಿ, ಹೊಸ ಭೇಟಿ ಪ್ರಾರಂಭಿಸಿ, ಅಥವಾ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಿರಿ.",
    notUnderstood: "ಸ್ಪಷ್ಟವಾಗಿ ಅರ್ಥವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಹೇಳಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.",
    nothingHeard: "ಏನೂ ಕೇಳಿಸಲಿಲ್ಲ. ನಿಲ್ಲಿಸಲು ಮುಚ್ಚಿ ಒತ್ತಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.",
    paused: "ವಿರಾಮದಲ್ಲಿದೆ. ಕೇಳಲು ಮುಂದುವರಿಸಿ ಒತ್ತಿ.",
    cancelled: "ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ.",
    found: (n) => `${n} ಕಂಡುಬಂದಿದೆ.`,
    foundNoVisit: (n) => `${n} ಕಂಡುಬಂದಿದೆ, ಆದರೆ ಇನ್ನೂ ಯಾವುದೇ ಭೇಟಿ ದಾಖಲಾಗಿಲ್ಲ.`,
    which: (n) => `ಯಾವ ಮನೆ? ${n.join(", ಅಥವಾ ")}?`,
    whichNumber: (n) => `ಈ ಹೆಸರಿನ ${n.length} ಮನೆಗಳಿವೆ. ${n.map((x, i) => `${i + 1}: ${x}.`).join(" ")} ಮೊದಲನೆಯದು, ಎರಡನೆಯದು ಎಂದು ಹೇಳಿ.`,
    didYouMean: (n) => `ನೀವು ${n} ಹೇಳಿದಿರಾ?`,
    notFound: (n) => `${n} ಎಂಬ ಕುಟುಂಬ ಸಿಗಲಿಲ್ಲ. ಹೊಸದು ಸೇರಿಸಲು ಹೇಳಿ: ಹೊಸ ಮನೆ ಪ್ರಾರಂಭಿಸಿ.`,
    whichHousehold: "ಯಾರ ಮನೆ? ಹೆಸರು ಹೇಳಿ.",
    previous: (n, d) => `${n}, ಹಿಂದಿನ ಭೇಟಿ ${d}.`,
    previousOpen: (x) => `ಬಾಕಿ ಕೆಲಸಗಳು: ${x.join(", ")}.`,
    noPrevious: (n) => `${n} ಅವರ ಹಿಂದಿನ ಭೇಟಿ ದಾಖಲಾಗಿಲ್ಲ.`,
    startAsk: "ಭೇಟಿ ಪ್ರಾರಂಭಿಸಬೇಕೇ?",
    beginSpeaking: "ಮಾತನಾಡಲು ಪ್ರಾರಂಭಿಸಿ.",
    otherDraft: (n) => `${n} ಅವರ ಅಪೂರ್ಣ ಭೇಟಿ ಇದೆ. ಹೊಸದು ಪ್ರಾರಂಭಿಸಿದರೆ ಅದು ಹೋಗುತ್ತದೆ. ಮುಂದುವರಿಸಬೇಕೇ?`,
    otherDraftUnnamed: "ಒಂದು ಅಪೂರ್ಣ ಭೇಟಿ ಇದೆ. ಹೊಸದು ಪ್ರಾರಂಭಿಸಿದರೆ ಅದು ಹೋಗುತ್ತದೆ. ಮುಂದುವರಿಸಬೇಕೇ?",
    today: (n, o) =>
      `${n === 0 ? "ಇಂದು ಯಾವುದೇ ಕೆಲಸ ಬಾಕಿ ಇಲ್ಲ." : `ಇಂದು ${n} ${n === 1 ? "ಕೆಲಸ ಇದೆ" : "ಕೆಲಸಗಳಿವೆ"}.`}${o > 0 ? ` ${o} ಹಳೆಯ ಬಾಕಿಯೂ ಇದೆ.` : ""}`,
    overdue: (n) => (n === 0 ? "ಯಾವುದೇ ಹಳೆಯ ಕೆಲಸ ಬಾಕಿ ಇಲ್ಲ." : `${n} ಹಳೆಯ ಕೆಲಸ ಬಾಕಿ ಇದೆ.`),
    week: (n) => (n === 0 ? "ಈ ವಾರ ಯಾವುದೇ ಕೆಲಸ ಇಲ್ಲ." : `ಈ ವಾರ ${n} ಕೆಲಸಗಳಿವೆ.`),
    opening: (w) => `${w} ತೆರೆಯಲಾಗುತ್ತಿದೆ.`,
    goingBack: "ಹಿಂದಕ್ಕೆ ಹೋಗುತ್ತಿದ್ದೇನೆ.",
    pages: {
      dashboard: "ಮುಖಪುಟ",
      followups: "ಫಾಲೋ-ಅಪ್",
      due: "ಕೆಲಸಗಳ ಪಟ್ಟಿ",
      households: "ಕುಟುಂಬಗಳು",
      registers: "ರಿಜಿಸ್ಟರ್",
      data: "ಬ್ಯಾಕಪ್ ಮತ್ತು ಸಿಂಕ್",
      programmes: "ಆರೋಗ್ಯ ಕಾರ್ಯಕ್ರಮಗಳು",
      referrals: "ರೆಫರಲ್‌ಗಳು",
      community: "ಸಮುದಾಯ ಚಟುವಟಿಕೆ",
      worklog: "ಡೈರಿ ಮತ್ತು ಯೋಜನೆ",
      sos: "ತುರ್ತು ಸಹಾಯ",
      more: "ಇನ್ನಷ್ಟು",
      "verify-queue": "ಹೆಸರುಗಳ ಪರಿಶೀಲನೆ",
      member: "ಹೊಸ ಸದಸ್ಯರು",
    },
    newName: "ಹೊಸ ಮನೆಯ ಹೆಸರು ಹೇಳಿ.",
    newVillage: (n) => `${n}. ಗ್ರಾಮ ಅಥವಾ ಬಡಾವಣೆ ಯಾವುದು? ಬಿಡಲು ಹೇಳಿ: ಬಿಡಿ.`,
    newExists: (n) => `${n} ಈಗಾಗಲೇ ಇದೆ. ಅದನ್ನೇ ತೆರೆಯಬೇಕೇ?`,
    newConfirm: (n, v) => `ಹೊಸ ಕುಟುಂಬ: ${n}${v ? `, ${v}` : ""}. ಸೇರಿಸಬೇಕೇ?`,
    newCreated: (n) => `${n} ಅವರ ಕುಟುಂಬ ಸೇರಿಸಲಾಗಿದೆ. ಭೇಟಿ ಪ್ರಾರಂಭಿಸಬೇಕೇ?`,
    notSaved: "ಉಳಿಸಲಾಗಲಿಲ್ಲ. ಪರದೆಯ ಮೇಲಿನ ಕಾರಣ ನೋಡಿ.",
    saveAsk: "ಪರದೆಯಲ್ಲಿರುವ ಮಾಹಿತಿ ಸರಿಯಾಗಿದೆಯೇ? ಭೇಟಿ ಉಳಿಸಬೇಕೇ?",
    saving: "ಉಳಿಸಲಾಗುತ್ತಿದೆ.",
    saveNothing: "ಇಲ್ಲಿ ಉಳಿಸಲು ಏನೂ ಇಲ್ಲ.",
    reviewFirst: "ಮೊದಲು ಮಾಹಿತಿ ಪರಿಶೀಲಿಸೋಣ.",
    discardAsk: "ಅಪೂರ್ಣ ಭೇಟಿಯನ್ನು ಅಳಿಸಬೇಕೇ?",
    discarded: "ಅಪೂರ್ಣ ಭೇಟಿ ತೆಗೆದುಹಾಕಲಾಗಿದೆ.",
    endVisit: "ಈ ಭೇಟಿ ಇನ್ನೂ ಉಳಿಸಲಾಗಿಲ್ಲ. ಮುಖಪುಟಕ್ಕೆ ಹೋಗಬೇಕೇ?",
    noVisitOpen: "ಸದ್ಯಕ್ಕೆ ಯಾವುದೇ ಭೇಟಿ ತೆರೆದಿಲ್ಲ.",
    changeAsk: "ಏನು ಬದಲಾಯಿಸಬೇಕು? ಉದಾಹರಣೆಗೆ: ತೂಕ 56 ಕೆಜಿ.",
    changeNowhere: "ಇಲ್ಲಿ ಬದಲಾಯಿಸಲು ಏನೂ ಇಲ್ಲ. ದಾಖಲೆ ತೆರೆದು Edit ಒತ್ತಿ.",
    noDestructive: "ಅಳಿಸುವುದು ಅಥವಾ ಬ್ಯಾಕಪ್ ಮರುಸ್ಥಾಪನೆ ಧ್ವನಿಯಿಂದ ಆಗುವುದಿಲ್ಲ. ಪರದೆಯ ಮೇಲೆ ಮಾಡಿ.",
    noGovernment: "ಈ ಆ್ಯಪ್ ಯಾವುದೇ ಸರ್ಕಾರಿ ಪೋರ್ಟಲ್‌ಗೆ ಸಂಪರ್ಕಗೊಂಡಿಲ್ಲ.",
    yesNoAgain: "ದಯವಿಟ್ಟು ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎಂದು ಹೇಳಿ.",
  },
} satisfies Record<"hi" | "en" | "mr" | "kn", GuideCopy>;

export const GUIDE_COPY: Record<AppLang, GuideCopy> = {
  ...GUIDE_BASE,
  hinglish: GUIDE_BASE.hi,
};
