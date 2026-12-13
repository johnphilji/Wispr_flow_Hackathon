/**
 * finaleCopy.ts – Hinglish / English / Marathi copy for voice status, spoken answers, the
 * continuity card, the stress test, the voice worklist and backup. Exposed as `t.finale`.
 */

import type { AppLang } from "./lang";
import type { VoiceErrorCode } from "./speech";

export interface FinaleCopy {
  voice: {
    title: string;
    idle: string;
    starting: string;
    listening: string;
    reconnecting: string;
    stopping: string;
    errorStatus: string;
    langLabel: string;
    langHint: string;
    micLabel: string;
    permGranted: string;
    permDenied: string;
    permPrompt: string;
    permUnknown: string;
    netLabel: string;
    netOn: string;
    netOff: string;
    svcLabel: string;
    svcUntested: string;
    svcOk: string;
    svcFailed: string;
    svcNone: string;
    svcNote: string;
    levelLabel: string;
    retry: string;
    typeInstead: string;
    useOnline: string;
    dismiss: string;
    kept: string;
    err: Record<VoiceErrorCode, string>;
  };
  chat: {
    speakAnswer: string;
    stopMic: string;
    readAloud: string;
    readAloudHint: string;
    sendAnswer: string;
    answerInput: string;
    quickReply: string;
  };
  visit: {
    restored: string;
    startFresh: string;
    newHousehold: string;
    setByHand: string;
    fieldConflict: string;
    pastOrFuture: string;
    pastDay: string;
    comingDay: string;
    unmatched: string;
    isThis: (name: string) => string;
    yesHousehold: (name: string) => string;
    nameMismatch: (spoken: string, chosen: string) => string;
  };
  cont: {
    title: string;
    subtitle: string;
    previous: string;
    today: string;
    next: string;
    firstVisit: string;
    noVisit: string;
    changed: string;
    unchanged: string;
    newly: string;
    notRecorded: string;
    missing: string;
    openThen: string;
    noOpenThen: string;
    created: string;
    stillOpen: string;
    completed: string;
    notDone: string;
    nextPlanned: string;
    noNextVisit: string;
    noActions: string;
    heard: string;
    due: string;
    selfCorrected: string;
    factNote: string;
    viewRecord: string;
  };
  work: {
    title: string;
    hint: string;
    placeholder: string;
    go: string;
    notUnderstood: string;
    whichOne: string;
    heardLabel: string;
    todayLine: (n: number) => string;
    overdueLine: (n: number) => string;
    weekLine: (n: number) => string;
    notFound: (name: string) => string;
    starting: (name: string) => string;
  };
  bak: {
    onDevice: string;
    inFile: string;
    households: string;
    visits: string;
    followups: string;
    valid: string;
    confirmReplace: string;
    demoTitle: string;
    demoIntro: string;
    demoBtn: string;
    demoYes: string;
    demoDone: string;
    demoFailed: string;
    fileDate: (date: string) => string;
    mergeEffect: (added: number, updated: number) => string;
    demoConfirm: (visits: number) => string;
  };
  stress: {
    title: string;
    intro: string;
    banner: string;
    limit: string;
    runAll: string;
    reset: string;
    run: string;
    pass: string;
    fail: string;
    notRun: string;
    input: string;
    expected: string;
    actual: string;
    fields: string;
    corrections: string;
    ambiguity: string;
    none: string;
    asks: string;
    tryTitle: string;
    tryPlaceholder: string;
    tryEmpty: string;
    manual: string;
    link: string;
    summary: (passed: number, total: number) => string;
  };
}

export const FINALE_COPY: Record<AppLang, FinaleCopy> = (() => {
  const base: Record<"hi" | "en" | "mr", FinaleCopy> = {
  hi: {
    voice: {
      title: "Awaaz ki jaanch",
      idle: "Mic band hai",
      starting: "Mic khul raha hai…",
      listening: "Sun raha hoon",
      reconnecting: "Dobara jud raha hoon. Aapka text safe hai.",
      stopping: "Aakhri shabd likh raha hoon…",
      errorStatus: "Awaaz ruk gayi",
      langLabel: "Bolne ki bhasha",
      langHint: "Upar HI / EN / MR se badlein",
      micLabel: "Mic ki ijazat",
      permGranted: "Mili hai",
      permDenied: "Band hai",
      permPrompt: "Pehli baar poochega",
      permUnknown: "Browser nahi batata",
      netLabel: "Browser ka internet",
      netOn: "Juda hai",
      netOff: "Nahi juda",
      svcLabel: "Awaaz pehchaan seva",
      svcUntested: "Abhi jaanchi nahi. Bolne par pata chalega.",
      svcOk: "Is screen par chal rahi hai",
      svcFailed: "Pichhli koshish nahi chali",
      svcNone: "Is browser me nahi hai",
      svcNote: "Internet juda hona is seva ki guarantee nahi hai. Internet ke bina awaaz tabhi chalti hai jab offline awaaz download ho; likhna hamesha chalta hai.",
      levelLabel: "Mic me awaaz",
      retry: "Phir se bolein",
      typeInstead: "Likh kar darj karein",
      useOnline: "Online awaaz chalu karein",
      dismiss: "Theek hai",
      kept: "Ab tak ka text safe hai.",
      err: {
        permission_denied: "Mic ki ijazat band hai. Address bar ke lock par tap karke mic allow karein.",
        no_speech: "Awaaz sunai nahi di. Phone paas laakar bolein.",
        no_microphone: "Mic nahi mila, ya koi aur app use kar raha hai.",
        network: "Awaaz pehchaan seva tak nahi pahunch paya. Internet dekhein, ya likhein.",
        service_unavailable: "Is browser ne awaaz pehchaan seva band rakhi hai. Chrome try karein, ya likhein.",
        language_unsupported: "Is bhasha me awaaz yahan nahi chalti. Upar se dusri bhasha chunein, ya likhein.",
        unsupported_browser: "Is browser me awaaz nahi chalti. Chrome ya Edge me kholein, ya likhein.",
        offline_voice_missing: "Offline mode chalu hai, par is bhasha ki offline awaaz is phone par nahi hai. Online awaaz chalu karein, ya likhein.",
        interrupted: "Mic apne aap band ho gaya. Phir se bolein.",
        start_failed: "Mic shuru nahi hua. Phir se koshish karein.",
        unknown: "Awaaz me dikkat aayi. Phir se bolein, ya likhein.",
      },
    },
    chat: {
      speakAnswer: "Jawab bolein",
      stopMic: "Mic band karein",
      readAloud: "Sawaal bolkar sunaayein",
      readAloudHint: "Sawaal ke baad mic apne aap khulega",
      sendAnswer: "Jawab bhejein",
      answerInput: "Jawab likhein",
      quickReply: "Jawab chunein",
    },
    visit: {
      restored: "Adhoori visit wapas aa gayi. Abhi save nahi hui hai.",
      startFresh: "Nayi shuru karein",
      newHousehold: "Nahi, naya ghar",
      setByHand: "Aapne khud bhara",
      fieldConflict: "sahi kaunsa hai?",
      pastOrFuture: "Beeta hua din, ya aane wala?",
      pastDay: "Beeta hua",
      comingDay: "Aane wala",
      unmatched: "Koi field nahi mila. Wajan, mahina, iron ya agli visit bol kar dekhein, ya field khud bharein.",
      isThis: (name: string) => `Kya yeh ${name} ka ghar hai?`,
      yesHousehold: (name: string) => `Haan, ${name}`,
      nameMismatch: (spoken: string, chosen: string) => `Aapne "${spoken}" kaha, par ghar ${chosen} chuna hai. Save karne se pehle dekh lein.`,
    },
    cont: {
      title: "Ghar ki kahani",
      subtitle: "Pichhli baar, aaj, aur aage",
      previous: "Pichhli visit",
      today: "Is visit me",
      next: "Aage",
      firstVisit: "Yeh is ghar ki pehli darj visit hai.",
      noVisit: "Abhi koi visit darj nahi hai.",
      changed: "Badla",
      unchanged: "Wahi hai",
      newly: "Naya darj",
      notRecorded: "Not recorded",
      missing: "Nahi bataya",
      openThen: "Tab ke baaki kaam",
      noOpenThen: "Koi kaam baaki nahi tha",
      created: "Naya kaam",
      stillOpen: "Abhi baaki",
      completed: "Poora hua",
      notDone: "Nahi hua",
      nextPlanned: "Agli visit",
      noNextVisit: "Tareekh darj nahi",
      noActions: "Koi kaam baaki nahi",
      heard: "Suna",
      due: "Kab tak",
      selfCorrected: "Bolte hue sudhara",
      factNote: "Sirf darj ki hui baatein. Koi medical raay nahi.",
      viewRecord: "Poora record dekhein",
    },
    work: {
      title: "Bolkar poochein",
      hint: "Jaise: \"Aaj ke pending follow-ups batao\" ya \"Sunita ka visit shuru karo\"",
      placeholder: "Yahan likh bhi sakte hain",
      go: "Dekhein",
      notUnderstood: "Samajh nahi aaya. Aaj ke kaam, overdue kaam, ya kisi ka naam bolkar visit shuru karein.",
      whichOne: "Kaunsa ghar? Ek chunein.",
      heardLabel: "Aapne kaha",
      todayLine: (n: number) => n === 0 ? "Aaj ke liye koi kaam baaki nahi." : `Aaj ke ${n} kaam hain.`,
      overdueLine: (n: number) => n === 0 ? "Koi overdue kaam nahi." : `${n} kaam overdue hain.`,
      weekLine: (n: number) => n === 0 ? "Is hafte koi kaam nahi." : `Is hafte ${n} kaam hain.`,
      notFound: (name: string) => `"${name}" naam ka koi ghar nahi mila. Naam dobara bolein, ya list se chunein.`,
      starting: (name: string) => `${name} ki visit khol raha hoon.`,
    },
    bak: {
      onDevice: "Is phone par abhi",
      inFile: "Is file me",
      households: "Ghar",
      visits: "Visits",
      followups: "Follow-ups",
      valid: "File sahi hai",
      confirmReplace: "Haan, is phone ka data hata kar file ka data rakhein",
      demoTitle: "Demo data",
      demoIntro: "Demo ghar wapas shuruaati haal me aa jaate hain. Aapke apne ghar nahi badalte.",
      demoBtn: "Demo data reset karein",
      demoYes: "Haan, reset karein",
      demoDone: "Demo data naya ho gaya.",
      demoFailed: "Reset nahi hua. Purana data waise hi hai.",
      fileDate: (date: string) => `File bani: ${date}`,
      mergeEffect: (a: number, u: number) => `Jodne par: ${a} naye, ${u} updated. Baaki waise hi.`,
      demoConfirm: (n: number) => `Demo gharon me darj ${n} visits hat jaayengi. Yeh wapas nahi aayegi.`,
    },
    stress: {
      title: "Engine ki jaanch",
      intro: "Yeh wahi code chalata hai jo asli visit me chalta hai.",
      banner: "Banaya hua test data. Kisi asli mahila ki jaankari nahi.",
      limit: "Pass hona sirf text samajhne ki jaanch hai. Isse mic ya awaaz pehchaan ki sahi-galat sabit nahi hoti.",
      runAll: "Sab chalayein",
      reset: "Reset",
      run: "Chalayein",
      pass: "Pass",
      fail: "Fail",
      notRun: "Nahi chala",
      input: "Input",
      expected: "Ummeed",
      actual: "Mila",
      fields: "Fields",
      corrections: "Sudhaar",
      ambiguity: "Sawaal",
      none: "Koi nahi",
      asks: "Poochta hai",
      tryTitle: "Apna vaakya try karein",
      tryPlaceholder: "Jaise: wajan 54 nahi 56 kilo, agli visit parso",
      tryEmpty: "Is vaakya me koi field nahi mila.",
      manual: "Haath se badla",
      link: "Engine ki jaanch kholein",
      summary: (p: number, n: number) => `${n} me se ${p} pass`,
    },
  },
  en: {
    voice: {
      title: "Voice check",
      idle: "Mic is off",
      starting: "Opening the mic…",
      listening: "Listening",
      reconnecting: "Reconnecting. Your text is safe.",
      stopping: "Finishing the last words…",
      errorStatus: "Voice stopped",
      langLabel: "Speaking language",
      langHint: "Change it with HI / EN / MR at the top",
      micLabel: "Mic permission",
      permGranted: "Allowed",
      permDenied: "Blocked",
      permPrompt: "Will ask first time",
      permUnknown: "Browser does not say",
      netLabel: "Browser connection",
      netOn: "Connected",
      netOff: "Offline",
      svcLabel: "Speech service",
      svcUntested: "Not tested yet. Speak to find out.",
      svcOk: "Working on this screen",
      svcFailed: "Last attempt failed",
      svcNone: "Not in this browser",
      svcNote: "Being online does not guarantee this service. Voice works without internet only after offline voice is downloaded; typing always works.",
      levelLabel: "Sound at the mic",
      retry: "Try again",
      typeInstead: "Type instead",
      useOnline: "Use online voice",
      dismiss: "OK",
      kept: "Everything heard so far is kept.",
      err: {
        permission_denied: "The microphone is blocked. Tap the lock in the address bar and allow it.",
        no_speech: "No voice heard. Hold the phone closer and speak.",
        no_microphone: "No microphone found, or another app is using it.",
        network: "Could not reach the speech service. Check the internet, or type.",
        service_unavailable: "This browser has the speech service turned off. Try Chrome, or type.",
        language_unsupported: "Voice in this language is not available here. Pick another language at the top, or type.",
        unsupported_browser: "Voice does not work in this browser. Open it in Chrome or Edge, or type.",
        offline_voice_missing: "Offline mode is on, but the offline voice for this language is not on this phone. Use online voice, or type.",
        interrupted: "The mic closed by itself. Tap to speak again.",
        start_failed: "The mic did not start. Try again.",
        unknown: "Voice had a problem. Try again, or type.",
      },
    },
    chat: {
      speakAnswer: "Speak your answer",
      stopMic: "Stop the mic",
      readAloud: "Read questions aloud",
      readAloudHint: "The mic opens after each question",
      sendAnswer: "Send answer",
      answerInput: "Type your answer",
      quickReply: "Choose an answer",
    },
    visit: {
      restored: "Your unfinished visit is back. It is not saved yet.",
      startFresh: "Start fresh",
      newHousehold: "No, new household",
      setByHand: "Entered by you",
      fieldConflict: "which is right?",
      pastOrFuture: "Was that a past day or a coming day?",
      pastDay: "Past",
      comingDay: "Coming",
      unmatched: "No field found in this. Try saying weight, month, iron or next visit, or fill a field yourself.",
      isThis: (name: string) => `Is this ${name}'s household?`,
      yesHousehold: (name: string) => `Yes, ${name}`,
      nameMismatch: (spoken: string, chosen: string) => `You said "${spoken}" but the household chosen is ${chosen}. Check before saving.`,
    },
    cont: {
      title: "Household continuity",
      subtitle: "Last time, today and next",
      previous: "Previous visit",
      today: "This visit",
      next: "Next",
      firstVisit: "This is the first recorded visit for this household.",
      noVisit: "No visit recorded yet.",
      changed: "Changed",
      unchanged: "Unchanged",
      newly: "Newly recorded",
      notRecorded: "Not recorded",
      missing: "Not mentioned",
      openThen: "Open at that time",
      noOpenThen: "Nothing was open",
      created: "New follow-up",
      stillOpen: "Still open",
      completed: "Completed",
      notDone: "Not completed",
      nextPlanned: "Next planned visit",
      noNextVisit: "No date recorded",
      noActions: "No follow-ups open",
      heard: "Heard",
      due: "Due",
      selfCorrected: "Corrected while speaking",
      factNote: "Recorded facts only. No medical judgement.",
      viewRecord: "Open full record",
    },
    work: {
      title: "Ask by voice",
      hint: "For example: \"Overdue follow-ups\" or \"Start visit for Sunita\"",
      placeholder: "You can also type here",
      go: "Go",
      notUnderstood: "Not understood. Ask for today's work, overdue work, or say a name to start a visit.",
      whichOne: "Which household? Choose one.",
      heardLabel: "You said",
      todayLine: (n: number) => n === 0 ? "Nothing is due today." : `${n} due today.`,
      overdueLine: (n: number) => n === 0 ? "Nothing is overdue." : `${n} overdue.`,
      weekLine: (n: number) => n === 0 ? "Nothing is due this week." : `${n} due this week.`,
      notFound: (name: string) => `No household named "${name}". Say the name again or pick from the list.`,
      starting: (name: string) => `Opening a visit for ${name}.`,
    },
    bak: {
      onDevice: "On this device now",
      inFile: "In this file",
      households: "Households",
      visits: "Visits",
      followups: "Follow-ups",
      valid: "The file is valid",
      confirmReplace: "Yes, remove this device's data and use the file",
      demoTitle: "Demo data",
      demoIntro: "Puts the demo households back to their starting state. Your own households are not touched.",
      demoBtn: "Reset demo data",
      demoYes: "Yes, reset",
      demoDone: "Demo data has been reset.",
      demoFailed: "Reset failed. Nothing was changed.",
      fileDate: (date: string) => `File made on ${date}`,
      mergeEffect: (a: number, u: number) => `Merging adds ${a} and updates ${u}. Everything else stays.`,
      demoConfirm: (n: number) => `${n} visits in demo households will be removed. This cannot be undone.`,
    },
    stress: {
      title: "Engine stress test",
      intro: "Runs the same code as a real visit.",
      banner: "Made-up test data. No real person's information.",
      limit: "A pass checks how text is understood. It does not prove how accurately speech is recognised.",
      runAll: "Run all",
      reset: "Reset",
      run: "Run",
      pass: "Pass",
      fail: "Fail",
      notRun: "Not run",
      input: "Input",
      expected: "Expected",
      actual: "Actual",
      fields: "Fields",
      corrections: "Corrections",
      ambiguity: "Question raised",
      none: "None",
      asks: "Asks",
      tryTitle: "Try your own sentence",
      tryPlaceholder: "For example: weight 54 kg, next visit tomorrow",
      tryEmpty: "No field found in this sentence.",
      manual: "Edited by hand",
      link: "Open engine stress test",
      summary: (p: number, n: number) => `${p} of ${n} pass`,
    },
  },
  mr: {
    voice: {
      title: "आवाज तपासणी",
      idle: "माइक बंद आहे",
      starting: "माइक सुरू होत आहे…",
      listening: "ऐकत आहे",
      reconnecting: "पुन्हा जोडत आहे. तुमचा मजकूर सुरक्षित आहे.",
      stopping: "शेवटचे शब्द लिहीत आहे…",
      errorStatus: "आवाज थांबला",
      langLabel: "बोलण्याची भाषा",
      langHint: "वर HI / EN / MR ने बदला",
      micLabel: "माइक परवानगी",
      permGranted: "दिली आहे",
      permDenied: "बंद आहे",
      permPrompt: "पहिल्यांदा विचारेल",
      permUnknown: "ब्राउझर सांगत नाही",
      netLabel: "ब्राउझर इंटरनेट",
      netOn: "जोडलेले",
      netOff: "ऑफलाइन",
      svcLabel: "आवाज ओळख सेवा",
      svcUntested: "अजून तपासले नाही. बोलल्यावर कळेल.",
      svcOk: "या स्क्रीनवर चालू आहे",
      svcFailed: "मागचा प्रयत्न अयशस्वी",
      svcNone: "या ब्राउझरमध्ये नाही",
      svcNote: "इंटरनेट असले तरी ही सेवा चालेलच असे नाही. ऑफलाइन आवाज डाउनलोड केली असेल तरच इंटरनेटशिवाय आवाज चालते; लिहिणे नेहमी चालते.",
      levelLabel: "माइकमधील आवाज",
      retry: "पुन्हा बोला",
      typeInstead: "लिहून नोंद करा",
      useOnline: "ऑनलाइन आवाज सुरू करा",
      dismiss: "ठीक आहे",
      kept: "आतापर्यंतचा मजकूर सुरक्षित आहे.",
      err: {
        permission_denied: "माइक बंद आहे. अॅड्रेस बारमधील कुलूप दाबून माइकला परवानगी द्या.",
        no_speech: "आवाज ऐकू आला नाही. फोन जवळ घेऊन बोला.",
        no_microphone: "माइक सापडला नाही किंवा दुसरे अॅप वापरत आहे.",
        network: "आवाज ओळख सेवेशी संपर्क झाला नाही. इंटरनेट पाहा किंवा लिहा.",
        service_unavailable: "या ब्राउझरने आवाज ओळख सेवा बंद ठेवली आहे. Chrome वापरा किंवा लिहा.",
        language_unsupported: "या भाषेत इथे आवाज चालत नाही. वर दुसरी भाषा निवडा किंवा लिहा.",
        unsupported_browser: "या ब्राउझरमध्ये आवाज चालत नाही. Chrome किंवा Edge वापरा, किंवा लिहा.",
        offline_voice_missing: "ऑफलाइन मोड सुरू आहे, पण या भाषेचा ऑफलाइन आवाज या फोनवर नाही. ऑनलाइन आवाज सुरू करा, किंवा लिहा.",
        interrupted: "माइक आपोआप बंद झाला. पुन्हा बोला.",
        start_failed: "माइक सुरू झाला नाही. पुन्हा प्रयत्न करा.",
        unknown: "आवाजात अडचण आली. पुन्हा बोला किंवा लिहा.",
      },
    },
    chat: {
      speakAnswer: "उत्तर बोला",
      stopMic: "माइक बंद करा",
      readAloud: "प्रश्न वाचून दाखवा",
      readAloudHint: "प्रश्नानंतर माइक आपोआप सुरू होईल",
      sendAnswer: "उत्तर पाठवा",
      answerInput: "उत्तर लिहा",
      quickReply: "उत्तर निवडा",
    },
    visit: {
      restored: "अपूर्ण भेट परत आली आहे. अजून सेव्ह झालेली नाही.",
      startFresh: "नवीन सुरू करा",
      newHousehold: "नाही, नवीन घर",
      setByHand: "तुम्ही भरले",
      fieldConflict: "बरोबर कोणते?",
      pastOrFuture: "मागचा दिवस की येणारा?",
      pastDay: "मागचा",
      comingDay: "येणारा",
      unmatched: "यात माहिती सापडली नाही. वजन, महिना, लोह किंवा पुढील भेट बोलून पाहा, किंवा स्वतः भरा.",
      isThis: (name: string) => `हे ${name} यांचे घर आहे का?`,
      yesHousehold: (name: string) => `हो, ${name}`,
      nameMismatch: (spoken: string, chosen: string) => `तुम्ही "${spoken}" म्हणालात, पण ${chosen} यांचे घर निवडले आहे. सेव्ह करण्याआधी तपासा.`,
    },
    cont: {
      title: "घराची सलग नोंद",
      subtitle: "मागच्या वेळी, आज आणि पुढे",
      previous: "मागील भेट",
      today: "या भेटीत",
      next: "पुढे",
      firstVisit: "ही या घराची पहिली नोंदवलेली भेट आहे.",
      noVisit: "अजून भेट नोंदवलेली नाही.",
      changed: "बदलले",
      unchanged: "तेच आहे",
      newly: "नवीन नोंद",
      notRecorded: "नोंद नाही",
      missing: "सांगितले नाही",
      openThen: "तेव्हाची बाकी कामे",
      noOpenThen: "काहीही बाकी नव्हते",
      created: "नवीन काम",
      stillOpen: "अजून बाकी",
      completed: "पूर्ण",
      notDone: "झाले नाही",
      nextPlanned: "पुढील भेट",
      noNextVisit: "तारीख नोंदवलेली नाही",
      noActions: "काहीही काम बाकी नाही",
      heard: "ऐकले",
      due: "कधीपर्यंत",
      selfCorrected: "बोलताना दुरुस्त",
      factNote: "फक्त नोंदवलेली माहिती. वैद्यकीय मत नाही.",
      viewRecord: "पूर्ण नोंद पाहा",
    },
    work: {
      title: "बोलून विचारा",
      hint: "उदा. \"आजची बाकी कामे सांगा\" किंवा \"सुनीताची भेट सुरू करा\"",
      placeholder: "इथे लिहूही शकता",
      go: "पाहा",
      notUnderstood: "समजले नाही. आजची कामे, थकीत कामे विचारा किंवा नाव सांगून भेट सुरू करा.",
      whichOne: "कोणते घर? एक निवडा.",
      heardLabel: "तुम्ही म्हणालात",
      todayLine: (n: number) => n === 0 ? "आज काही काम बाकी नाही." : `आज ${n} कामे आहेत.`,
      overdueLine: (n: number) => n === 0 ? "काहीही थकीत नाही." : `${n} कामे थकीत आहेत.`,
      weekLine: (n: number) => n === 0 ? "या आठवड्यात काही काम नाही." : `या आठवड्यात ${n} कामे आहेत.`,
      notFound: (name: string) => `"${name}" नावाचे घर सापडले नाही. नाव पुन्हा सांगा किंवा यादीतून निवडा.`,
      starting: (name: string) => `${name} यांची भेट उघडत आहे.`,
    },
    bak: {
      onDevice: "या फोनवर आत्ता",
      inFile: "या फाइलमध्ये",
      households: "घरे",
      visits: "भेटी",
      followups: "पुढील कामे",
      valid: "फाइल योग्य आहे",
      confirmReplace: "हो, या फोनवरील माहिती काढून फाइलमधील ठेवा",
      demoTitle: "डेमो डेटा",
      demoIntro: "डेमो घरे सुरुवातीच्या स्थितीत येतात. तुमची स्वतःची घरे बदलत नाहीत.",
      demoBtn: "डेमो डेटा रीसेट करा",
      demoYes: "हो, रीसेट करा",
      demoDone: "डेमो डेटा रीसेट झाला.",
      demoFailed: "रीसेट झाले नाही. काहीही बदलले नाही.",
      fileDate: (date: string) => `फाइल तयार: ${date}`,
      mergeEffect: (a: number, u: number) => `जोडल्यास ${a} नवीन, ${u} अपडेट. बाकी तसेच राहील.`,
      demoConfirm: (n: number) => `डेमो घरांतील ${n} भेटी काढल्या जातील. हे परत येणार नाही.`,
    },
    stress: {
      title: "इंजिन तपासणी",
      intro: "खऱ्या भेटीत चालतो तोच कोड इथे चालतो.",
      banner: "तयार केलेला चाचणी डेटा. कोणाचीही खरी माहिती नाही.",
      limit: "पास होणे म्हणजे फक्त मजकूर समजण्याची तपासणी. आवाज ओळख किती अचूक आहे हे यातून सिद्ध होत नाही.",
      runAll: "सर्व चालवा",
      reset: "रीसेट",
      run: "चालवा",
      pass: "पास",
      fail: "नापास",
      notRun: "चालवले नाही",
      input: "इनपुट",
      expected: "अपेक्षित",
      actual: "मिळाले",
      fields: "माहिती",
      corrections: "दुरुस्ती",
      ambiguity: "प्रश्न",
      none: "नाही",
      asks: "विचारतो",
      tryTitle: "तुमचे वाक्य वापरून पाहा",
      tryPlaceholder: "उदा. वजन ५४ किलो, पुढची भेट परवा",
      tryEmpty: "या वाक्यात माहिती सापडली नाही.",
      manual: "हाताने बदलले",
      link: "इंजिन तपासणी उघडा",
      summary: (p: number, n: number) => `${n} पैकी ${p} पास`,
    },
  },
};
  const kn: FinaleCopy = {
    ...base.en,
    voice: {
      ...base.en.voice,
      title: "ಧ್ವನಿ ಸ್ಥಿತಿ",
      idle: "ಸಿದ್ಧ",
      starting: "ಮೈಕ್ ಪ್ರಾರಂಭವಾಗುತ್ತಿದೆ…",
      listening: "ಕೇಳುತ್ತಿದ್ದೇನೆ…",
      reconnecting: "ಮತ್ತೆ ಸಂಪರ್ಕಿಸಲಾಗುತ್ತಿದೆ…",
      stopping: "ನಿಲ್ಲಿಸಲಾಗುತ್ತಿದೆ…",
      errorStatus: "ದೋಷ",
      langLabel: "ಧ್ವನಿ ಭಾಷೆ",
      micLabel: "ಮೈಕ್ರೋಫೋನ್",
      retry: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
      typeInstead: "ಬದಲಿಗೆ ಟೈಪ್ ಮಾಡಿ",
      useOnline: "ಆನ್‌ಲೈನ್ ಧ್ವನಿ ಬಳಸಿ",
      err: {
        ...base.en.voice.err,
        offline_voice_missing: "ಆಫ್‌ಲೈನ್ ಮೋಡ್ ಆನ್ ಇದೆ, ಆದರೆ ಈ ಭಾಷೆಯ ಆಫ್‌ಲೈನ್ ಧ್ವನಿ ಈ ಫೋನ್‌ನಲ್ಲಿ ಇಲ್ಲ. ಆನ್‌ಲೈನ್ ಧ್ವನಿ ಬಳಸಿ, ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.",
      },
      dismiss: "ಮುಚ್ಚಿ",
    },
    chat: {
      ...base.en.chat,
      speakAnswer: "ಉತ್ತರ ಹೇಳಿ",
      stopMic: "ಮೈಕ್ ನಿಲ್ಲಿಸಿ",
      readAloud: "ಓದಿ ಹೇಳಿ",
      sendAnswer: "ಕಳುಹಿಸಿ",
    },
    cont: {
      ...base.en.cont,
      title: "ಹಿಂದಿನ ಭೇಟಿಯಿಂದ ಬದಲಾವಣೆ",
      subtitle: "ಈ ಭೇಟಿ ಮತ್ತು ಹಿಂದಿನ ಭೇಟಿಯ ಹೋಲಿಕೆ",
      previous: "ಹಿಂದಿನ ಭೇಟಿ",
      today: "ಇಂದು",
      next: "ಮುಂದಿನ ಕ್ರಮ",
      firstVisit: "ಮೊದಲ ದಾಖಲಾದ ಭೇಟಿ",
    },
  };
  return {
    ...base,
    kn,
    hinglish: base.hi,
  };
})();
