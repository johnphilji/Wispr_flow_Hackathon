/** sosCopy.ts – Words of /sos: emergency calls, location SMS, contacts, glossary. */

import { langPick, type AppLang } from "./lang";
import type { ContactRole, Helpline } from "./emergency";

interface SosCopy {
  title: string; sub: string; call: string; sms: string; smsHint: string; finding: string; skip: string;
  opened: string; openedNoPlace: string; noPlace: string; message: string;
  contacts: string; contactsHint: string; roles: Record<ContactRole, string>; save: string; saved: string; badPhone: string; notSaved: string;
  helplines: string; helplinesHint: string; lines: Record<Helpline, string>;
  glossary: string; glossaryHint: string; ask: string; none: string; listen: string;
}

const COPY: Record<AppLang, SosCopy> = {
  hi: {
    title: "आपातकाल और मदद", sub: "बिना इंटरनेट के चलता है। कॉल और SMS के लिए नेटवर्क चाहिए।",
    call: "112 पर कॉल करें", sms: "लोकेशन का SMS भेजें", smsHint: "SMS ऐप खुलेगा। भेजने का बटन आप दबाएँगी।",
    finding: "लोकेशन ढूँढ रही हूँ…", skip: "लोकेशन के बिना भेजें", opened: "SMS तैयार है। अब भेजें दबाएँ।",
    openedNoPlace: "लोकेशन नहीं मिली। SMS में अपनी जगह लिखें।", noPlace: "लोकेशन नहीं मिली। मैं यहाँ हूँ:", message: "मुझे मदद चाहिए। मैं आशा कार्यकर्ता हूँ। मेरी जगह:",
    contacts: "मेरे नंबर", contactsHint: "ये सिर्फ़ इसी फ़ोन पर रहते हैं।", roles: { trusted: "भरोसेमंद व्यक्ति (SOS)", anm: "ANM", phc: "PHC" },
    save: "सेव करें", saved: "नंबर सेव हो गए।", badPhone: "सही फ़ोन नंबर लिखें।", notSaved: "नंबर सेव नहीं हुए।",
    helplines: "हेल्पलाइन", helplinesHint: "सेवा राज्य के हिसाब से अलग हो सकती है।",
    lines: { "112": "सभी आपातकाल", "108": "एम्बुलेंस", "102": "गर्भवती और शिशु के लिए एम्बुलेंस", "181": "महिला हेल्पलाइन", "1098": "चाइल्ड हेल्पलाइन", "14416": "मानसिक स्वास्थ्य (टेली-मानस)" },
    glossary: "शब्दों के मतलब", glossaryHint: "बोलकर पूछें, जैसे “ANC का मतलब”।", ask: "कौन सा शब्द?", none: "यह शब्द यहाँ नहीं है।", listen: "सुनें",
  },
  hinglish: {
    title: "Emergency aur madad", sub: "Bina internet ke chalta hai. Call aur SMS ke liye network chahiye.",
    call: "112 par call karein", sms: "Location ka SMS bhejein", smsHint: "SMS app khulega. Bhejne ka button aap dabayengi.",
    finding: "Location dhoondh rahi hoon…", skip: "Location ke bina bhejein", opened: "SMS taiyar hai. Ab bhejein dabayein.",
    openedNoPlace: "Location nahi mili. SMS mein apni jagah likhein.", noPlace: "Location nahi mili. Main yahan hoon:", message: "Mujhe madad chahiye. Main ASHA karyakarta hoon. Meri jagah:",
    contacts: "Mere number", contactsHint: "Ye sirf isi phone par rehte hain.", roles: { trusted: "Bharosemand vyakti (SOS)", anm: "ANM", phc: "PHC" },
    save: "Save karein", saved: "Number save ho gaye.", badPhone: "Sahi phone number likhein.", notSaved: "Number save nahi hue.",
    helplines: "Helpline", helplinesHint: "Seva rajya ke hisaab se alag ho sakti hai.",
    lines: { "112": "Sabhi emergency", "108": "Ambulance", "102": "Garbhvati aur shishu ke liye ambulance", "181": "Mahila helpline", "1098": "Child helpline", "14416": "Mansik swasthya (Tele-MANAS)" },
    glossary: "Shabdon ke matlab", glossaryHint: "Bolkar poochein, jaise “ANC ka matlab”.", ask: "Kaun sa shabd?", none: "Ye shabd yahan nahi hai.", listen: "Sunein",
  },
  en: {
    title: "Emergency and help", sub: "Works without internet. Calls and SMS need a phone signal.",
    call: "Call 112", sms: "Send my location by SMS", smsHint: "Opens your SMS app. You press send.",
    finding: "Finding your location…", skip: "Send without location", opened: "The SMS is ready. Now press send.",
    openedNoPlace: "Location not found. Write where you are in the SMS.", noPlace: "Location not found. I am at:", message: "I need help. I am an ASHA worker. My location:",
    contacts: "My numbers", contactsHint: "These stay only on this phone.", roles: { trusted: "Trusted person (SOS)", anm: "ANM", phc: "PHC" },
    save: "Save", saved: "Numbers saved.", badPhone: "Enter a valid phone number.", notSaved: "The numbers were not saved.",
    helplines: "Helplines", helplinesHint: "Services can differ by state.",
    lines: { "112": "All emergencies", "108": "Ambulance", "102": "Ambulance for pregnancy and infants", "181": "Women's helpline", "1098": "Child helpline", "14416": "Mental health (Tele-MANAS)" },
    glossary: "What words mean", glossaryHint: "Ask by voice, for example “ANC meaning”.", ask: "Which word?", none: "That word is not here.", listen: "Listen",
  },
  mr: {
    title: "आपत्कालीन मदत", sub: "इंटरनेटशिवाय चालते. कॉल आणि SMS साठी नेटवर्क हवे.",
    call: "112 वर कॉल करा", sms: "लोकेशनचा SMS पाठवा", smsHint: "SMS ॲप उघडेल. पाठवण्याचे बटण तुम्ही दाबाल.",
    finding: "लोकेशन शोधत आहे…", skip: "लोकेशनशिवाय पाठवा", opened: "SMS तयार आहे. आता पाठवा दाबा.",
    openedNoPlace: "लोकेशन मिळाले नाही. SMS मध्ये तुमची जागा लिहा.", noPlace: "लोकेशन मिळाले नाही. मी इथे आहे:", message: "मला मदत हवी आहे. मी आशा कार्यकर्ती आहे. माझी जागा:",
    contacts: "माझे नंबर", contactsHint: "हे फक्त याच फोनवर राहतात.", roles: { trusted: "विश्वासू व्यक्ती (SOS)", anm: "ANM", phc: "PHC" },
    save: "सेव्ह करा", saved: "नंबर सेव्ह झाले.", badPhone: "योग्य फोन नंबर लिहा.", notSaved: "नंबर सेव्ह झाले नाहीत.",
    helplines: "हेल्पलाइन", helplinesHint: "राज्यानुसार सेवा वेगळी असू शकते.",
    lines: { "112": "सर्व आपत्कालीन सेवा", "108": "रुग्णवाहिका", "102": "गरोदर माता व बाळासाठी रुग्णवाहिका", "181": "महिला हेल्पलाइन", "1098": "चाइल्ड हेल्पलाइन", "14416": "मानसिक आरोग्य (टेली-मानस)" },
    glossary: "शब्दांचे अर्थ", glossaryHint: "बोलून विचारा, जसे “ANC म्हणजे काय”.", ask: "कोणता शब्द?", none: "हा शब्द इथे नाही.", listen: "ऐका",
  },
  kn: {
    title: "ತುರ್ತು ಮತ್ತು ಸಹಾಯ", sub: "ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ. ಕರೆ ಮತ್ತು SMS ಗೆ ನೆಟ್‌ವರ್ಕ್ ಬೇಕು.",
    call: "112 ಗೆ ಕರೆ ಮಾಡಿ", sms: "ನನ್ನ ಸ್ಥಳವನ್ನು SMS ಮಾಡಿ", smsHint: "SMS ಆ್ಯಪ್ ತೆರೆಯುತ್ತದೆ. ಕಳುಹಿಸುವ ಬಟನ್ ನೀವು ಒತ್ತುತ್ತೀರಿ.",
    finding: "ನಿಮ್ಮ ಸ್ಥಳ ಹುಡುಕುತ್ತಿದ್ದೇನೆ…", skip: "ಸ್ಥಳವಿಲ್ಲದೆ ಕಳುಹಿಸಿ", opened: "SMS ಸಿದ್ಧವಾಗಿದೆ. ಈಗ ಕಳುಹಿಸಿ ಒತ್ತಿ.",
    openedNoPlace: "ಸ್ಥಳ ಸಿಗಲಿಲ್ಲ. SMS ನಲ್ಲಿ ನಿಮ್ಮ ಸ್ಥಳ ಬರೆಯಿರಿ.", noPlace: "ಸ್ಥಳ ಸಿಗಲಿಲ್ಲ. ನಾನು ಇಲ್ಲಿದ್ದೇನೆ:", message: "ನನಗೆ ಸಹಾಯ ಬೇಕು. ನಾನು ಆಶಾ ಕಾರ್ಯಕರ್ತೆ. ನನ್ನ ಸ್ಥಳ:",
    contacts: "ನನ್ನ ಸಂಖ್ಯೆಗಳು", contactsHint: "ಇವು ಈ ಫೋನ್‌ನಲ್ಲಿ ಮಾತ್ರ ಇರುತ್ತವೆ.", roles: { trusted: "ನಂಬಿಕಸ್ಥ ವ್ಯಕ್ತಿ (SOS)", anm: "ANM", phc: "PHC" },
    save: "ಉಳಿಸಿ", saved: "ಸಂಖ್ಯೆಗಳನ್ನು ಉಳಿಸಲಾಗಿದೆ.", badPhone: "ಸರಿಯಾದ ಫೋನ್ ಸಂಖ್ಯೆ ಬರೆಯಿರಿ.", notSaved: "ಸಂಖ್ಯೆಗಳು ಉಳಿಯಲಿಲ್ಲ.",
    helplines: "ಸಹಾಯವಾಣಿ", helplinesHint: "ಸೇವೆ ರಾಜ್ಯಕ್ಕೆ ತಕ್ಕಂತೆ ಬದಲಾಗಬಹುದು.",
    lines: { "112": "ಎಲ್ಲಾ ತುರ್ತು ಸೇವೆ", "108": "ಆಂಬ್ಯುಲೆನ್ಸ್", "102": "ಗರ್ಭಿಣಿ ಮತ್ತು ಶಿಶುಗಳಿಗೆ ಆಂಬ್ಯುಲೆನ್ಸ್", "181": "ಮಹಿಳಾ ಸಹಾಯವಾಣಿ", "1098": "ಮಕ್ಕಳ ಸಹಾಯವಾಣಿ", "14416": "ಮಾನಸಿಕ ಆರೋಗ್ಯ (ಟೆಲಿ-ಮಾನಸ್)" },
    glossary: "ಪದಗಳ ಅರ್ಥ", glossaryHint: "ಮಾತನಾಡಿ ಕೇಳಿ, ಉದಾಹರಣೆಗೆ “ANC ಎಂದರೆ ಏನು”.", ask: "ಯಾವ ಪದ?", none: "ಈ ಪದ ಇಲ್ಲಿ ಇಲ್ಲ.", listen: "ಕೇಳಿ",
  },
};

export const sosCopy = (lang: AppLang): SosCopy => langPick(COPY, lang);

interface GuideCopy {
  title: string; tabs: { danger: string; words: string; kit: string; schemes: string }; kitNote: string; why: string;
  /** Ages from UIP_REFERENCE_MILESTONES (programmes.ts). */
  vaccines: { title: string; note: string; ages: string[] }; goNow: string; mother: string; baby: string; schemeNote: string;
  citizen: string; citizenSub: string; enter: string; asha: string; privacy: string;
}

/** The health guide, and the page for families (/citizen). */
const GUIDE: Record<AppLang, GuideCopy> = {
  hi: {
    title: "सेहत की जानकारी", tabs: { danger: "ख़तरे के लक्षण", words: "शब्द", kit: "आशा किट", schemes: "योजनाएँ" }, kitNote: "यहाँ सिर्फ़ मतलब लिखा है। किसे और कितना देना है, ANM से पूछें। किट राज्य के अनुसार अलग हो सकती है।", vaccines: { title: "बच्चे के टीके की उम्र", note: "तारीख़ MCP कार्ड पर देखें या ANM से पूछें।", ages: ["जन्म पर", "6, 10 और 14 हफ़्ते", "9 से 12 महीने", "16 से 24 महीने", "5 से 6, 10 और 16 साल"] }, why: "यह क्यों ज़रूरी है?",
    goNow: "इनमें से कुछ भी दिखे तो तुरंत अस्पताल जाएँ या 108 पर कॉल करें।", mother: "माँ में", baby: "नवजात शिशु में", schemeNote: "नियम बदल सकते हैं। आशा या अस्पताल से पक्का करें।",
    citizen: "परिवार स्वास्थ्य गाइड", citizenSub: "बिना अकाउंट और बिना इंटरनेट के।", enter: "मैं परिवार से हूँ: स्वास्थ्य गाइड खोलें", asha: "आशा कार्यकर्ता? यहाँ से लॉगिन करें", privacy: "यहाँ किसी परिवार का रिकॉर्ड नहीं दिखता।",
  },
  hinglish: {
    title: "Sehat ki jaankari", tabs: { danger: "Khatre ke lakshan", words: "Shabd", kit: "ASHA kit", schemes: "Yojnayein" }, kitNote: "Yahan sirf matlab likha hai. Kise aur kitna dena hai, ANM se poochhein. Kit rajya ke hisaab se alag ho sakti hai.", vaccines: { title: "Bachche ke teeke ki umar", note: "Tareekh MCP card par dekhein ya ANM se poochhein.", ages: ["Janam par", "6, 10 aur 14 hafte", "9 se 12 mahine", "16 se 24 mahine", "5 se 6, 10 aur 16 saal"] }, why: "Yeh kyun zaroori hai?",
    goNow: "Inmein se kuch bhi dikhe to turant aspatal jaayein ya 108 par call karein.", mother: "Maa mein", baby: "Navjaat shishu mein", schemeNote: "Niyam badal sakte hain. ASHA ya aspatal se pakka karein.",
    citizen: "Parivar Swasthya Guide", citizenSub: "Bina account aur bina internet ke.", enter: "Main parivar se hoon: swasthya guide kholein", asha: "ASHA karyakarta? Yahan se login karein", privacy: "Yahan kisi parivar ka record nahi dikhta.",
  },
  en: {
    title: "Health information", tabs: { danger: "Danger signs", words: "Words", kit: "ASHA kit", schemes: "Schemes" }, kitNote: "Only the meaning is given here. Ask the ANM who should take it and how much. The kit can differ by state.", vaccines: { title: "Child vaccine ages", note: "See the dates on the MCP card or ask the ANM.", ages: ["At birth", "6, 10 and 14 weeks", "9 to 12 months", "16 to 24 months", "5 to 6, 10 and 16 years"] }, why: "Why?",
    goNow: "If you see any of these, go to hospital now or call 108.", mother: "In the mother", baby: "In a newborn baby", schemeNote: "Rules can change. Check with your ASHA or the hospital.",
    citizen: "Family Health Guide", citizenSub: "No account and no internet needed.", enter: "I am a family member: open the health guide", asha: "ASHA worker? Log in here", privacy: "No family's records are shown here.",
  },
  mr: {
    title: "आरोग्याची माहिती", tabs: { danger: "धोक्याची लक्षणे", words: "शब्द", kit: "आशा किट", schemes: "योजना" }, kitNote: "येथे फक्त अर्थ दिला आहे. कोणाला आणि किती द्यायचे ते ANM ला विचारा. किट राज्यानुसार वेगळे असू शकते.", vaccines: { title: "बाळाच्या लसीकरणाचे वय", note: "तारखा MCP कार्डवर पाहा किंवा ANM ला विचारा.", ages: ["जन्मावेळी", "6, 10 आणि 14 आठवडे", "9 ते 12 महिने", "16 ते 24 महिने", "5 ते 6, 10 आणि 16 वर्षे"] }, why: "हे का महत्त्वाचे?",
    goNow: "यापैकी काहीही दिसल्यास लगेच रुग्णालयात जा किंवा 108 वर कॉल करा.", mother: "आईमध्ये", baby: "नवजात बाळामध्ये", schemeNote: "नियम बदलू शकतात. आशा किंवा रुग्णालयाकडून खात्री करा.",
    citizen: "कुटुंब आरोग्य गाइड", citizenSub: "खाते आणि इंटरनेटशिवाय.", enter: "मी कुटुंबातील आहे: आरोग्य गाइड उघडा", asha: "आशा कार्यकर्ती? येथे लॉगिन करा", privacy: "येथे कोणत्याही कुटुंबाची नोंद दिसत नाही.",
  },
  kn: {
    title: "ಆರೋಗ್ಯ ಮಾಹಿತಿ", tabs: { danger: "ಅಪಾಯದ ಲಕ್ಷಣ", words: "ಪದಗಳು", kit: "ಆಶಾ ಕಿಟ್", schemes: "ಯೋಜನೆಗಳು" }, kitNote: "ಇಲ್ಲಿ ಅರ್ಥ ಮಾತ್ರ ಇದೆ. ಯಾರಿಗೆ, ಎಷ್ಟು ಕೊಡಬೇಕು ಎಂದು ANM ಅವರನ್ನು ಕೇಳಿ. ಕಿಟ್ ರಾಜ್ಯಕ್ಕೆ ತಕ್ಕಂತೆ ಬದಲಾಗಬಹುದು.", vaccines: { title: "ಮಗುವಿನ ಲಸಿಕೆ ವಯಸ್ಸು", note: "ದಿನಾಂಕಗಳನ್ನು MCP ಕಾರ್ಡ್‌ನಲ್ಲಿ ನೋಡಿ ಅಥವಾ ANM ಅವರನ್ನು ಕೇಳಿ.", ages: ["ಹುಟ್ಟಿದಾಗ", "6, 10 ಮತ್ತು 14 ವಾರಗಳು", "9 ರಿಂದ 12 ತಿಂಗಳು", "16 ರಿಂದ 24 ತಿಂಗಳು", "5 ರಿಂದ 6, 10 ಮತ್ತು 16 ವರ್ಷ"] }, why: "ಏಕೆ?",
    goNow: "ಇವುಗಳಲ್ಲಿ ಯಾವುದಾದರೂ ಕಂಡರೆ ತಕ್ಷಣ ಆಸ್ಪತ್ರೆಗೆ ಹೋಗಿ ಅಥವಾ 108 ಗೆ ಕರೆ ಮಾಡಿ.", mother: "ತಾಯಿಯಲ್ಲಿ", baby: "ನವಜಾತ ಶಿಶುವಿನಲ್ಲಿ", schemeNote: "ನಿಯಮಗಳು ಬದಲಾಗಬಹುದು. ಆಶಾ ಅಥವಾ ಆಸ್ಪತ್ರೆಯಲ್ಲಿ ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.",
    citizen: "ಕುಟುಂಬ ಆರೋಗ್ಯ ಮಾರ್ಗದರ್ಶಿ", citizenSub: "ಖಾತೆ ಮತ್ತು ಇಂಟರ್ನೆಟ್ ಬೇಡ.", enter: "ನಾನು ಕುಟುಂಬದವರು: ಆರೋಗ್ಯ ಮಾರ್ಗದರ್ಶಿ ತೆರೆಯಿರಿ", asha: "ಆಶಾ ಕಾರ್ಯಕರ್ತೆ? ಇಲ್ಲಿ ಲಾಗಿನ್ ಮಾಡಿ", privacy: "ಇಲ್ಲಿ ಯಾವುದೇ ಕುಟುಂಬದ ದಾಖಲೆ ಕಾಣುವುದಿಲ್ಲ.",
  },
};

export const guideCopy = (lang: AppLang): GuideCopy => langPick(GUIDE, lang);
