/** tourCopy.ts – The first-time tour and the name question. */

import { langPick, type AppLang } from "./lang";

interface TourCopy {
  name: string; hello: (name: string) => string; welcome: string;
  next: string; back: string; again: string; skip: string; done: string; open: string;
  steps: { visit: string; due: string; households: string; glossary: string; voice: string };
}

const COPY: Record<AppLang, TourCopy> = {
  hi: {
    name: "आपको क्या कहकर बुलाऊँ?", hello: (n) => (n ? `नमस्ते ${n}!` : "नमस्ते!"), welcome: "आशा साथी में आपका स्वागत है। चलिए, 30 सेकंड में देखते हैं कि यह ऐप कैसे काम करता है।",
    next: "आगे", back: "पीछे", again: "फिर सुनें", skip: "छोड़ें", done: "शुरू करें", open: "ऐप कैसे चलाएँ",
    steps: { visit: "नई विज़िट यहाँ से शुरू करें। आप बोलिए, फ़ॉर्म अपने आप भरता है।", due: "आज किन घरों में जाना है, यहाँ देखें।", households: "यहाँ हर परिवार की पुरानी जानकारी है, और पिछली बार से क्या बदला।", glossary: "आपातकाल के नंबर और स्वास्थ्य शब्दों के मतलब यहाँ हैं, बिना इंटरनेट भी।", voice: "यह बटन दबाकर कभी भी साथी से पूछिए।" },
  },
  hinglish: {
    name: "Aapko kya kehkar bulaun?", hello: (n) => (n ? `Namaste ${n}!` : "Namaste!"), welcome: "ASHA Saathi mein aapka swagat hai. Chaliye, 30 second mein dekhte hain ki yeh app kaise kaam karta hai.",
    next: "Aage", back: "Peeche", again: "Phir sunein", skip: "Chhodein", done: "Shuru karein", open: "App kaise chalayein",
    steps: { visit: "Nayi visit yahan se shuru karein. Aap boliye, form apne aap bharta hai.", due: "Aaj kin gharon mein jana hai, yahan dekhein.", households: "Yahan har parivar ki purani jaankari hai, aur pichhli baar se kya badla.", glossary: "Emergency number aur health shabdon ke matlab yahan hain, bina internet bhi.", voice: "Yeh button dabakar kabhi bhi Saathi se poochhiye." },
  },
  en: {
    name: "What should I call you?", hello: (n) => (n ? `Namaste ${n}!` : "Namaste!"), welcome: "Welcome to ASHA Saathi. Let us see how this app works, in 30 seconds.",
    next: "Next", back: "Back", again: "Hear again", skip: "Skip", done: "Start", open: "How to use the app",
    steps: { visit: "Start a new visit here. You speak, and the form fills itself.", due: "See which homes to visit today.", households: "Every family's history is here, and what changed since last time.", glossary: "Emergency numbers and the meaning of health words are here, even without internet.", voice: "Tap this button any time to ask Saathi." },
  },
  mr: {
    name: "तुम्हाला काय म्हणून हाक मारू?", hello: (n) => (n ? `नमस्कार ${n}!` : "नमस्कार!"), welcome: "आशा साथीमध्ये तुमचे स्वागत आहे. चला, 30 सेकंदांत पाहू हे ॲप कसे चालते.",
    next: "पुढे", back: "मागे", again: "पुन्हा ऐका", skip: "वगळा", done: "सुरू करा", open: "ॲप कसे वापरायचे",
    steps: { visit: "नवीन भेट येथून सुरू करा. तुम्ही बोला, फॉर्म आपोआप भरतो.", due: "आज कोणत्या घरी जायचे आहे ते येथे पाहा.", households: "प्रत्येक कुटुंबाची जुनी माहिती येथे आहे, आणि मागच्या वेळेपासून काय बदलले.", glossary: "आपत्कालीन नंबर आणि आरोग्य शब्दांचे अर्थ येथे आहेत, इंटरनेटशिवायही.", voice: "हे बटण दाबून कधीही साथीला विचारा." },
  },
  kn: {
    name: "ನಿಮ್ಮನ್ನು ಏನೆಂದು ಕರೆಯಲಿ?", hello: (n) => (n ? `ನಮಸ್ಕಾರ ${n}!` : "ನಮಸ್ಕಾರ!"), welcome: "ಆಶಾ ಸಾಥಿಗೆ ಸ್ವಾಗತ. ಈ ಆ್ಯಪ್ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ ಎಂದು 30 ಸೆಕೆಂಡುಗಳಲ್ಲಿ ನೋಡೋಣ.",
    next: "ಮುಂದೆ", back: "ಹಿಂದೆ", again: "ಮತ್ತೆ ಕೇಳಿ", skip: "ಬಿಟ್ಟುಬಿಡಿ", done: "ಪ್ರಾರಂಭಿಸಿ", open: "ಆ್ಯಪ್ ಬಳಸುವುದು ಹೇಗೆ",
    steps: { visit: "ಹೊಸ ಭೇಟಿಯನ್ನು ಇಲ್ಲಿಂದ ಪ್ರಾರಂಭಿಸಿ. ನೀವು ಮಾತನಾಡಿ, ಫಾರ್ಮ್ ತಾನೇ ತುಂಬುತ್ತದೆ.", due: "ಇಂದು ಯಾವ ಮನೆಗಳಿಗೆ ಹೋಗಬೇಕು ಎಂದು ಇಲ್ಲಿ ನೋಡಿ.", households: "ಪ್ರತಿ ಕುಟುಂಬದ ಹಳೆಯ ಮಾಹಿತಿ ಇಲ್ಲಿದೆ, ಕಳೆದ ಬಾರಿಯಿಂದ ಏನು ಬದಲಾಗಿದೆ ಎಂಬುದೂ ಇದೆ.", glossary: "ತುರ್ತು ಸಂಖ್ಯೆಗಳು ಮತ್ತು ಆರೋಗ್ಯ ಪದಗಳ ಅರ್ಥ ಇಲ್ಲಿವೆ, ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದೆಯೂ.", voice: "ಈ ಬಟನ್ ಒತ್ತಿ ಯಾವಾಗ ಬೇಕಾದರೂ ಸಾಥಿಯನ್ನು ಕೇಳಿ." },
  },
};
export const tourCopy = (lang: AppLang): TourCopy => langPick(COPY, lang);

/** Set by the login button, read once by the dashboard: that tap is what lets the greeting make sound. */
const GREET = "asha.greet";
const TOUR_DONE = "asha.tour_done.v1";

export function askForGreeting(): void {
  try {
    sessionStorage.setItem(GREET, "1");
  } catch {
    // No greeting
  }
}
export function takeGreeting(): "tour" | "hello" | null {
  try {
    if (!sessionStorage.getItem(GREET)) return null;
    sessionStorage.removeItem(GREET);
    return localStorage.getItem(TOUR_DONE) ? "hello" : "tour";
  } catch {
    return null;
  }
}
export function markTourDone(): void {
  try {
    localStorage.setItem(TOUR_DONE, "1");
  } catch {
    // Shown again next login
  }
}

const FREE = {
  hi: { free: "बिना छुए बात करें", sounds: "छोटी आवाज़ें", next: (n: string) => `अब ${n} के घर।` },
  hinglish: { free: "Bina chhue baat karein", sounds: "Chhoti awaazein", next: (n: string) => `Ab ${n} ke ghar.` },
  en: { free: "Hands-free", sounds: "Small sounds", next: (n: string) => `Next, ${n}'s house.` },
  mr: { free: "स्पर्शाशिवाय बोला", sounds: "लहान आवाज", next: (n: string) => `आता ${n} यांचे घर.` },
  kn: { free: "ಮುಟ್ಟದೆ ಮಾತನಾಡಿ", sounds: "ಸಣ್ಣ ಶಬ್ದಗಳು", next: (n: string) => `ಈಗ ${n} ಅವರ ಮನೆ.` },
};
export const handsFreeCopy = (lang: AppLang) => langPick(FREE, lang);
