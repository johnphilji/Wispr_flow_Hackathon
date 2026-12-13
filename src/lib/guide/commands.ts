/**
 * commands.ts – What the worker can tell the Voice Guide, in Hindi, Hinglish, English and Marathi.
 * Rule-based and offline. Anything unclear is "unknown"; nothing is guessed.
 */

import type { FormId } from "../forms/schemas";

export type GuidePage =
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
  | "verify-queue"
  | "more";

export type GuideCommand =
  | { kind: "new_household" }
  /** Add a family member, for a household if one was named. */
  | { kind: "new_member"; name: string }
  | { kind: "open_household"; name: string }
  | { kind: "previous_visit"; name: string }
  | { kind: "start_visit"; name: string }
  | { kind: "list"; scope: "today" | "overdue" | "week" | "priority"; open: boolean }
  | { kind: "page"; page: GuidePage; query?: string }
  /** Open one of the voice forms, for a household if one was named. */
  | { kind: "form"; form: FormId; name: string }
  | { kind: "back" }
  /** Make the referral this screen is asking for. */
  | { kind: "refer" }
  | { kind: "offline"; on: boolean }
  | { kind: "end_visit" | "change" | "repeat" | "save" | "cancel" | "next" | "pause" | "manual" | "help" }
  /** Understood, but never done by voice. */
  | { kind: "refused"; why: "destructive" | "government" }
  | { kind: "unknown" };

/** Words that frame a request. Whatever is left over is the household's name. */
const FRAME = new Set(
  (
    "ka ki ke ko kaa kii kee se me mein par pe hai hain hoon ho h tha the a an to do for with of at in on my please ji " +
    "didi karo kar karein kare kariye kijiye karna karni karte kro karao do dijiye de dena batao bataiye bata batana " +
    "sunao sunaiye dikhao dikhaiye dikha kholo khol kholiye kholna jao jaao jaana jana jaiye jaye jaayein chalo chalna " +
    "chahiye chahti chahta mujhe hume humein hamein main ab aaj abhi shuru shuroo start begin open show tell go hear " +
    "visit visits vizit daura mulaqat ghar household house home parivar family pichhli pichli pichhla pichla previous last " +
    "record jaankari jankari details want would like let me us i s wala wali waale yahan " +
    "का की के को से में पर है हैं हूँ हूं करो कर करें कीजिए करना करनी दो दीजिए बताओ बताइए बता बताना सुनाओ सुनाइए दिखाओ " +
    "दिखाइए खोलो खोल खोलिए खोलना जाओ जाना जाइए चलो चलना चाहिए चाहती चाहता मुझे हमें अब आज अभी शुरू शुरु शुरुआत विजिट " +
    "विज़िट दौरा मुलाकात मुलाक़ात घर परिवार हाउसहोल्ड पिछली पिछला पिछले जानकारी रिकॉर्ड " +
    "करा करायची करायचे आहे उघडा उघड सांगा सांग ऐकवा दाखवा जा जायचे जायचं मला आता सुरू सुरु भेट भेटीची भेटीचे व्हिजिट " +
    "घरी घराचे कुटुंब मागची मागील मागचे माहिती यांचे यांची यांचा यांच्या"
  )
    .split(/\s+/)
    .map((w) => w.normalize("NFC"))
);

const words = (text: string) =>
  text
    .normalize("NFC")
    .replace(/['’]s\b/gi, " ")
    .split(/[\s,।.!?"]+/)
    .filter(Boolean);

export function nameIn(text: string): string {
  return words(text)
    .filter((w) => !FRAME.has(w.toLowerCase()))
    // Marathi joins the possessive to the name: "सुनीताचे घर"
    .map((w) => (w.length > 4 ? w.replace(/(?:च्या|ची|चा|चे|ला)$/, "") : w))
    .join(" ")
    .trim();
}

/** Matches whole words, also in Devanagari where \b does not work. */
function has(text: string, alternatives: string): boolean {
  return new RegExp(`(?:^|[\\s,।.!?])(?:${alternatives})(?=[\\s,।.!?]|$)`, "i").test(text);
}

const wordRe = (alternatives: string) => new RegExp(`(?<=^|[\\s,।.!?])(?:${alternatives})(?=[\\s,।.!?]|$)`, "gi");

const NEW = "naya|naye|nayi|nai|new|add|नया|नये|नए|नई|नवीन|नवे|नवं";
const HOME =
  "ghar|household|house|parivar|family|घर|घरी|घराचे|घरात|परिवार|हाउसहोल्ड|कुटुंब";
const MEMBER = "member|members|sadasya|id card|aadhaar|aadhar|adhar|id scan|scan id|मेंबर|सदस्य|सदस्या|आधार|आईडी|आईडी कार्ड|ओळखपत्र|ಸದಸ್ಯ|ಸದಸ್ಯರನ್ನು";
const VISIT = "visit|visits|vizit|daura|mulaqat|विजिट|विज़िट|दौरा|मुलाकात|मुलाक़ात|भेट|भेटीची|भेटीचे|व्हिजिट";
const PREVIOUS = "pichhli|pichli|pichhla|pichla|previous|last|पिछली|पिछला|पिछले|मागची|मागील|मागचे|मागच्या";
const START = "shuru|shuroo|start|begin|शुरू|शुरु|सुरू|सुरु";
const OPEN = "kholo|khol|kholiye|open|dikhao|dikhaiye|show|jao|jaao|go|chalo|खोलो|खोलिए|दिखाओ|दिखाइए|जाओ|चलो|उघडा|दाखवा|जा";
const TASKS =
  "kaam|kam|task|tasks|pending|due|follow-up|follow-ups|followup|followups|follow up|follow ups|list|काम|पेंडिंग|फॉलो-अप|फॉलोअप|फॉलो अप|लिस्ट|कामे|कामं|यादी|बाकी|ಕೆಲಸ|ಕೆಲಸಗಳು";

const CHECKUP = "checkup|check-up|check up|check|jaanch|janch|चेकअप|चेक अप|जांच|जाँच|तपासणी";
const FORM_ACTION = `${OPEN}|${START}|checkup|check-up|check up|check|jaanch|janch|form|darj|bharo|likho|चेकअप|चेक अप|चेक|जांच|जाँच|फॉर्म|फ़ॉर्म|दर्ज|भरो|तपासणी|नोंद|ತೆರೆ|ತೆರೆಯಿರಿ`;
const PREGNANCY = "pregnancy|pregnant|garbhavastha|garbhvati|garbhwati|anc|प्रेगनेंसी|प्रेग्नेंसी|प्रेगनेंट|प्रेग्नेंट|गर्भावस्था|गर्भवती|गरोदर|गरोदरपण|ಗರ್ಭಿಣಿ";
const FORMS: Array<[FormId, string]> = [
  ["newborn", "newborn|new born|navjat|navjaat|nawjat|hbnc|नवजात|न्यूबॉर्न|ನವಜಾತ"],
  ["child", "baccha|bacche|bachcha|bachche|bachha|bachhe|child|children|shishu|teeka|tika|teekakaran|tikakaran|immunisation|immunization|vaccination|vaccine|vaccines|बच्चा|बच्चे|शिशु|टीका|टीके|टीकाकरण|लस|लसीकरण|बाळ|बाळाची|ಲಸಿಕೆ|ಮಗು"],
  ["ncd", "ncd|cbac|bp|blood pressure|diabetes|sugar|एनसीडी|सीबैक|बीपी|शुगर|मधुमेह|ಬಿಪಿ"],
  ["general", "bukhar|fever|bimari|beemari|illness|बुखार|बीमारी|ताप|आजार|ಜ್ವರ"],
];
const FORM_WORDS = `${PREGNANCY}|${FORMS.map(([, w]) => w).join("|")}|${FORM_ACTION}`;

/** Full control phrases. "शेर करो" and "सेब करो" are what the offline model hears for "सेव करो"; saving always asks first. During dictation only these exact sentences act as commands. */
const CONTROLS: Array<[GuideCommand["kind"], RegExp]> = [
  ["save", /^(?:(?:isko |ise |visit |record )?save(?: karo| kar do| karein| kardo| the visit| it| visit)?|(?:इसे |इसको |विजिट )?सेव(?: करो| कर दो| करें)|(?:शेर|शेव|सेब|जमा|सुरक्षित) करो|(?:भेट )?(?:सेव्ह|जतन) करा)$/],
  ["end_visit", /^(?:visit (?:band|khatam|bandh)(?: karo| kar do| karein)?|(?:end|stop|finish|close)(?: the)? visit|विजिट (?:बंद|खत्म|ख़त्म)(?: करो| कर दो)?|भेट (?:बंद करा|संपवा|संपली))$/],
  ["cancel", /^(?:cancel(?: karo| kar do| it| karein)?|rehne do|raddh? karo|कैंसल(?: करो| कर दो)?|कैंसिल(?: करो| कर दो)?|रद्द करो|रहने दो|रद्द करा|राहू द्या|कॅन्सल करा)$/],
  ["repeat", /^(?:(?:dobara|dubara|phir se|fir se|wapas)(?: bolo| boliye| batao| sunao)|repeat(?: that| it| karo)?|say (?:it|that) again|(?:दोबारा|दुबारा|फिर से)(?: बोलो| बोलिए| बताओ| सुनाओ)|पुन्हा (?:सांगा|बोला))$/],
  ["change", /^(?:(?:isko|ise|isse|yeh|ye|this) ?(?:badlo|badal do|change karo|theek karo)|badlo|change (?:this|it)|(?:इसको|इसे|ये|यह) (?:बदलो|बदल दो|ठीक करो)|बदलो|(?:हे |हा )?बदला)$/],
  ["back", /^(?:(?:wapas|vapas|peeche|piche) (?:jao|jaao|chalo)|go back|back|(?:वापस|पीछे) (?:जाओ|चलो)|मागे (?:जा|चला)|परत (?:जा|चला)|ಹಿಂದೆ (?:ಹೋಗು|ಹೋಗಿ))$/],
  ["next", /^(?:aage (?:badho|badhiye|chalo|badhein)|go (?:ahead|on)|continue(?: karo)?|आगे (?:बढ़ो|बढो|बढ़िए|चलो)|पुढे (?:जा|चला))$/],
  ["pause", /^(?:ruko|rukiye|ruk jao|pause(?: karo)?|wait|sunna band karo|stop(?: listening)?|bas|रुको|रुकिए|रुक जाओ|सुनना बंद करो|बस|थांबा|ऐकणे बंद करा)$/],
  ["manual", /^(?:(?:main |mai )?(?:likhungi|likhunga|type karungi|type karunga)|manual(?: mode)?|likhna hai|(?:switch to )?(?:typing|manual)|लिखूंगी|लिखूँगी|लिखना है|मी लिहिते|लिहायचे आहे)$/],
  ["refer", /^(?:(?:generate|generic|create|make)(?: the| a)? (?:referral(?: slip)?|reference|refer all|wrestle)|referral(?: slip)? (?:banao|bana do|banaiye|banayein|nikalo)|refer karo|(?:रेफरल|रेफ़रल)(?: स्लिप)? (?:बनाओ|बना दो|बनाइए|बनवा)|रेफर करो|ರೆಫರಲ್ ಮಾಡಿ)$/],
  ["help", /^(?:help|madad(?: karo)?|kya bol sakti hoon|what can i say|मदद(?: करो)?|मदत(?: करा)?|क्या बोल सकती हूँ|काय सांगू शकते)$/],
];

const clean = (text: string) =>
  words(text.toLowerCase()).join(" ").replace(/(?:^(?:please|ok|achha|अच्छा) | (?:please|ji|जी|na|ना)$)/g, "").trim();

/** "Offline mode on", "gaon offline mode chalu karo". A whole sentence, like the controls above. */
const OFFLINE =
  /^(?:(?:turn|switch) (on|off) )?(?:the )?(?:village |gaon |gaav |गांव |गाँव |गाव )?(?:offline|off line|ऑफलाइन|ऑफ़लाइन|ऑफ लाइन)(?: mode| मोड)?(?: (on|off|chalu|shuru|band|चालू|शुरू|बंद|सुरू|ऑन|ऑफ))?(?: (?:karo|kar do|karein|करो|कर दो|करा))?$/;

export function exactControl(text: string): GuideCommand | null {
  const t = clean(text);
  const offline = OFFLINE.exec(t);
  if (offline) return { kind: "offline", on: !/^(?:off|band|बंद|ऑफ)$/.test(offline[1] ?? offline[2] ?? "on") };
  const hit = CONTROLS.find(([, re]) => re.test(t));
  return hit ? ({ kind: hit[0] } as GuideCommand) : null;
}

export function parseGuideCommand(utterance: string): GuideCommand {
  const text = clean(utterance);
  if (!text) return { kind: "unknown" };
  const control = exactControl(text);
  if (control) return control;

  if (has(text, "government|sarkar|sarkari|portal|rch|abdm|abha|सरकार|सरकारी|पोर्टल|शासन|शासकीय")) {
    return { kind: "refused", why: "government" };
  }
  if (
    has(text, "delete|mitao|mita|hatao|hata|remove|erase|restore|clear|डिलीट|मिटाओ|मिटा|हटाओ|हटा|हटवा|पुसा|रिस्टोर") ||
    (has(text, "sab|sabhi|saare|all|सब|सभी|सारे|सर्व") &&
      has(text, "band|complete|close|done|khatam|बंद|पूरा|पूरे|पूर्ण"))
  ) {
    return { kind: "refused", why: "destructive" };
  }

  if (has(text, "high risk|highrisk|khatra|khatre|priority|sabse pehle|हाई रिस्क|खतरा|खतरे|सबसे पहले|प्रायोरिटी|जोखीम|आधी कोणाकडे")) {
    return { kind: "list", scope: "priority", open: has(text, OPEN) };
  }
  if (has(text, "sos|s o s|emergency|helpline|ambulance|glossary|shabdkosh|इमरजेंसी|एमरजेंसी|आपातकाल|हेल्पलाइन|एंबुलेंस|एम्बुलेंस|शब्दकोश|आपत्कालीन|रुग्णवाहिका|ತುರ್ತು|ಆಂಬ್ಯುಲೆನ್ಸ್") && !has(text, VISIT)) {
    return { kind: "page", page: "sos" };
  }
  if (has(text, "schedule|shedule|brief|briefing|route|aaj ka plan|today's plan|my day|शेड्यूल|शेड्युल|ब्रीफ|रूट|आज का प्लान|वेळापत्रक")) {
    return { kind: "list", scope: "today", open: has(text, OPEN) };
  }
  if (has(text, NEW + "|jodo|jod do|scan|जोड़ो|जोडो|स्कैन|स्कॅन|जोडा|ಸೇರಿಸಿ") && has(text, MEMBER)) {
    return { kind: "new_member", name: nameIn(text.replace(wordRe(`${MEMBER}|${NEW}|jodo|jod do|scan|जोड़ो|जोडो|स्कैन|स्कॅन|जोडा|ಸೇರಿಸಿ`), " ")) };
  }
  if (has(text, "naam ki jaanch|naam jaancho|naam jancho|name check|check names|check spelling|spelling|verify|नाम की जाँच|नाम की जांच|स्पेलिंग|नावांची तपासणी|ಹೆಸರು ಪರಿಶೀಲನೆ")) {
    return { kind: "page", page: "verify-queue" };
  }
  if (has(text, "drug kit|dawa kit|kit stock|meri kit|my kit|asha kit|stock|दवा किट|मेरी किट|आशा किट|स्टॉक|माझी किट|ಆಶಾ ಕಿಟ್")) {
    return { kind: "page", page: "worklog", query: "tab=kit" };
  }
  if (has(text, NEW) && has(text, HOME)) return { kind: "new_household" };
  if (has(text, PREVIOUS) && has(text, VISIT)) return { kind: "previous_visit", name: nameIn(text) };
  // "Sunita ke bacche ka checkup", "teekakaran kholo", "BP form" – but "Baby Devi ka ghar" is a house.
  if (!has(text, HOME) && (has(text, FORM_ACTION) || (has(text, VISIT) && !has(text, TASKS)))) {
    const name = nameIn(text.replace(wordRe(FORM_WORDS), " "));
    const form = FORMS.find(([, w]) => has(text, w));
    if (form) return { kind: "form", form: form[0], name };
    if (has(text, PREGNANCY)) return { kind: "start_visit", name };
  }
  if (has(text, START) && has(text, VISIT)) return { kind: "start_visit", name: nameIn(text) };
  // "Start Sunita's checkup"
  if (has(text, START) && has(text, CHECKUP)) return { kind: "start_visit", name: nameIn(text.replace(wordRe(CHECKUP), " ")) };

  if (has(text, "referral|refer|रेफरल|रेफर|संदर्भ|ರೆಫರಲ್")) {
    return { kind: "page", page: "referrals", query: has(text, NEW + "|record|karna|बनाना|दर्ज|नोंद") ? "new=1" : undefined };
  }
  if (has(text, "community|vhsnd|uhsnd|vhsnc|mas|jas|meeting|samiti|सामुदायिक|बैठक|समिती|मीटिंग")) {
    return { kind: "page", page: "community" };
  }
  if (has(text, "immunisation|immunization|vaccination|vaccine|teeka|teekakaran|टीका|टीकाकरण|लसीकरण|लस")) {
    return { kind: "page", page: "programmes", query: "tab=immunisation" };
  }
  if (has(text, "tb|tuberculosis|malaria|leprosy|dots|टीबी|क्षयरोग|मलेरिया|कुष्ठ")) {
    return { kind: "page", page: "programmes", query: "tab=communicable" };
  }
  if (has(text, "cbac|ncd|bp|diabetes|sugar|cancer|elderly|सीबैक|बीपी|शुगर|मधुमेह")) {
    return { kind: "page", page: "programmes", query: "tab=ncd_cbac" };
  }
  if (has(text, "diary|incentive|scheme|entitlement|jsy|jssk|nikshay|डायरी|प्रोत्साहन|योजना")) {
    return { kind: "page", page: "worklog" };
  }
  if (has(text, "program|programmes|programs|seva|कार्यक्रम|सेवा")) {
    return { kind: "page", page: "programmes" };
  }

  if (has(text, "dashboard|home page|homepage|डैशबोर्ड|डॅशबोर्ड|होम पेज")) return { kind: "page", page: "dashboard" };
  if (has(text, "backup|cloud|sync|बैकअप|बॅकअप|क्लाउड|सिंक")) return { kind: "page", page: "data" };
  if (has(text, "register|registers|records|रजिस्टर|नोंदवही") && has(text, OPEN)) return { kind: "page", page: "registers" };

  const open = has(text, OPEN);
  // "Parivar ki soochi kholo": all families, not a family of that name
  if (open && has(text, `${HOME}|families|households`) && has(text, "soochi|suchi|list|सूची|लिस्ट|यादी")) {
    return { kind: "page", page: "households" };
  }
  if (has(text, "overdue|over due|late|purane|chhoote|chhute|ओवरड्यू|पुराने|छूटे|जुनी|थकीत|राहिलेली")) {
    return { kind: "list", scope: "overdue", open };
  }
  if (has(text, "hafte|hafta|week|हफ्ते|हफ़्ते|आठवड्यात|आठवडा|आठवड्याची")) return { kind: "list", scope: "week", open };
  if (has(text, TASKS)) {
    const today = has(text, "aaj|today|आज|आजची|आजचे");
    if (open && !today && has(text, "follow-up|follow-ups|followup|followups|follow up|follow ups|फॉलो-अप|फॉलोअप|फॉलो अप")) {
      return { kind: "page", page: "followups" };
    }
    return { kind: "list", scope: "today", open };
  }

  if (has(text, HOME) || open) {
    const name = nameIn(text);
    if (name && !has(text, "pending")) return { kind: "open_household", name };
    if (has(text, "households|sabhi ghar|gharon|pending|घरों|कुटुंबे") || (open && has(text, HOME))) {
      return has(text, "pending") ? { kind: "list", scope: "today", open: true } : { kind: "page", page: "households" };
    }
  }
  return { kind: "unknown" };
}

/** Screen names worth recognising when the recogniser slips by a letter or two. */
const SPELLINGS = (
  "immunisation immunization vaccination teekakaran newborn navjat pregnancy programmes referrals referral " +
  "households dashboard register community checkup pending backup " +
  "टीकाकरण नवजात रेफरल रजिस्टर डैशबोर्ड प्रेगनेंसी कार्यक्रम लसीकरण"
)
  .split(" ")
  .map((w) => w.normalize("NFC"));

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

/**
 * Second try for a misheard screen name: "imunizasion kholo". Only ever opens a screen or reads a
 * list; nothing that changes data can come out of a guess.
 */
export function parseMisheard(utterance: string): GuideCommand | null {
  const fixed = clean(utterance)
    .split(" ")
    .map((w) => {
      if (w.length < 5 || SPELLINGS.includes(w)) return w;
      const limit = w.length >= 8 ? 3 : 1;
      const near = SPELLINGS.filter((s) => s[0] === w[0] && distance(w, s) <= limit);
      return near.sort((a, b) => distance(w, a) - distance(w, b))[0] ?? w;
    })
    .join(" ");
  if (fixed === clean(utterance)) return null;
  const c = parseGuideCommand(fixed);
  return c.kind === "page" || c.kind === "list" || c.kind === "form" ? c : null;
}

/** A short sentence that only asks for another screen; said while dictating, it is not dictation. */
export function isNavigation(utterance: string): boolean {
  const text = clean(utterance);
  if (text.split(" ").length > 4 || !has(text, OPEN)) return false;
  const c = parseGuideCommand(text);
  return c.kind === "page" || (c.kind === "form" && !c.name);
}

/** "uska naam Meena Rao hai" -> "Meena Rao" */
export function cleanSpokenName(text: string): string {
  const frame = new Set(
    "naam name uska unka iska ghar is hai hain the it's its gaon village mohalla नाम उसका उनका इसका घर है हैं गाँव गांव मोहल्ला नाव गाव आहे त्यांचे"
      .split(" ")
      .map((w) => w.normalize("NFC"))
  );
  const kept = words(text).filter((w) => !frame.has(w.toLowerCase()));
  return kept
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ")
    .slice(0, 80);
}
