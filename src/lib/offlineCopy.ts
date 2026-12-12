/**
 * offlineCopy.ts – Hinglish / English / Marathi copy for on-device storage, cloud sync and
 * conflicts. Exposed as `t.off`. "Cloud" always means the ASHA Saathi cloud, never a government system.
 */

import type { AppLang } from "./lang";
import type { InstallError } from "./voice/models";
import type { VoiceMode } from "./voice/providers";

export type AuthErrorCode = "bad_login" | "network" | "other_worker" | "unknown";

export interface OfflineCopy {
  store: { opening: string; openFailed: string; retry: string; writeFailed: string };
  wipe: {
    unsynced: (n: number) => string;
    cloudKept: string;
    failed: string;
  };
  voice: {
    title: string;
    mode: Record<VoiceMode, string>;
    offer: (mb: number) => string;
    download: (mb: number) => string;
    needsNet: string;
    downloading: (done: number, total: number) => string;
    cancel: string;
    installed: (mb: number) => string;
    remove: (lang: string) => string;
    notOffered: string;
    noMarathi: string;
    englishWeak: string;
    packReady: string;
    packOffer: string;
    packInstall: string;
    packLoading: string;
    onlyDevice: string;
    onlyDeviceHelp: string;
    note: string;
    err: Record<Exclude<InstallError, "cancelled">, string>;
  };
  sync: {
    title: string;
    savedHere: string;
    waiting: (n: number) => string;
    syncing: string;
    synced: string;
    failed: string;
    conflict: (n: number) => string;
    localOnly: string;
    notConfigured: string;
    notConfiguredHelp: string;
    signedOut: string;
    signedOutHelp: string;
    signedInAs: (who: string) => string;
    lastSync: (when: string) => string;
    neverSynced: string;
    pendingCount: (n: number) => string;
    failedCount: (n: number) => string;
    syncNow: string;
    retryFailed: string;
    notGovernment: string;
    email: string;
    password: string;
    signIn: string;
    signingIn: string;
    signOut: string;
    signOutKeeps: string;
    removeToo: string;
    removeWarn: (n: number) => string;
    removeConfirm: string;
    cancel: string;
    err: Record<AuthErrorCode, string>;
    conflictsTitle: string;
    conflictHelp: string;
    mine: string;
    theirs: string;
    keepMine: string;
    keepTheirs: string;
    deletedCopy: string;
    sameValues: string;
    replaceBlocked: string;
  };
}

const OFFLINE_BASE = {
  hi: {
    store: {
      opening: "Aapka register khul raha hai…",
      openFailed:
        "Is phone ka register abhi nahi khul paya. Aapka data mitaya nahi gaya hai. Baaki tabs band karke dobara koshish karein.",
      retry: "Dobara koshish karein",
      writeFailed: "Pichhla badlav save nahi hua. Phone ki storage check karke dobara karein.",
    },
    wipe: {
      unsynced: (n) =>
        `${n} badlav abhi cloud tak nahi pahunche hain. Mitane par ye hamesha ke liye chale jayenge.`,
      cloudKept: "Sirf is phone se data hatega. Cloud me pahunchi copy nahi mitegi.",
      failed: "Data nahi mit paya. Dobara koshish karein.",
    },
    voice: {
      title: "Offline awaaz",
      mode: {
        offline: "Offline awaaz (isi phone par)",
        online: "Online awaaz pehchaan",
        unavailable: "Internet nahi – awaaz uplabdh nahi",
        manual: "Likhkar bharein",
      },
      offer: (n) => `Ek baar ${n} MB download karne par Hindi awaaz bina internet ke chalegi. Wi-Fi behtar hai.`,
      download: (n) => `Download karein (${n} MB)`,
      needsNet: "Pehli baar download ke liye internet chahiye.",
      downloading: (d, n) => `Download ho raha hai: ${d} / ${n} MB`,
      cancel: "Rokein",
      installed: (n) => `Is phone par taiyaar hai (${n} MB). Internet ke bina chalegi.`,
      remove: (l) => `${l}: offline awaaz hatayein`,
      notOffered: "Is server par offline awaaz set nahi hai. Online awaaz aur likhna chalta hai.",
      noMarathi: "Marathi ke liye offline awaaz abhi uplabdh nahi hai. Offline mein likhkar bharein.",
      englishWeak: "English offline awaaz kam sahi hai. Likha hua dhyan se check karein.",
      packReady: "Browser is bhasha ko isi phone par pehchaan sakta hai.",
      packOffer: "Aapka browser is bhasha ka offline pack download kar sakta hai. Size browser batata nahi hai.",
      packInstall: "Browser ka pack download karein",
      packLoading: "Browser pack download kar raha hai…",
      onlyDevice: "Awaaz sirf isi phone par rakhein",
      onlyDeviceHelp: "Online awaaz pehchaan kabhi use nahi hogi. Offline awaaz na ho to likhkar bharein.",
      note: "Online awaaz mein browser aapki awaaz apni seva ko bhej sakta hai. ASHA Saathi awaaz ki recording save nahi karta.",
      err: {
        network: "Download nahi hua. Internet dekhkar phir se karein.",
        checksum: "File sahi nahi aayi, isliye rakhi nahi gayi. Phir se karein.",
        storage: "Phone mein jagah kam hai. Jagah banakar phir se karein.",
        insecure: "Is address (http) par browser offline awaaz save nahi karta. https se kholein.",
      },
    },
    sync: {
      title: "ASHA Saathi cloud",
      savedHere: "Is phone par saved",
      waiting: (n) => `Internet ka intezaar – ${n} baaki`,
      syncing: "Sync ho raha hai…",
      synced: "ASHA Saathi cloud me synced",
      failed: "Sync nahi hua – phir koshish hogi",
      conflict: (n) => `${n} record aapki jaanch chahte hain`,
      localOnly: "Demo data – sirf is phone par",
      notConfigured: "Cloud sync set nahi hai",
      notConfiguredHelp: "App poori tarah chal rahi hai. Sab kuch is phone par save hota hai.",
      signedOut: "Cloud sync ke liye sign in karein",
      signedOutHelp:
        "Sign in karne par is phone ke asli (demo nahi) households, visits aur follow-ups cloud me jayenge. Sign in ke bina bhi app chalti hai.",
      signedInAs: (who) => `Sign in: ${who}`,
      lastSync: (when) => `Aakhri sync: ${when}`,
      neverSynced: "Abhi tak sync nahi hua",
      pendingCount: (n) => `${n} badlav bhejne baaki`,
      failedCount: (n) => `${n} badlav cloud ne nahi liye`,
      syncNow: "Abhi sync karein",
      retryFailed: "Dobara bhejein",
      notGovernment: "Yeh kisi sarkari system me jama karna nahi hai.",
      email: "Email",
      password: "Password",
      signIn: "Sign in",
      signingIn: "Sign in ho raha hai…",
      signOut: "Sign out",
      signOutKeeps: "Sign out ke baad bhi data is phone par rahega aur yahan dikhega.",
      removeToo: "Sign out karke is phone se data hatayein",
      removeWarn: (n) =>
        n > 0
          ? `Ruken: ${n} badlav abhi cloud me nahi hain. Hatane par ye hamesha ke liye chale jayenge.`
          : "Is phone se saare records hat jayenge. Cloud ki copy rahegi.",
      removeConfirm: "Haan, is phone se hatayein",
      cancel: "Rehne dein",
      err: {
        bad_login: "Email ya password sahi nahi hai.",
        network: "Cloud tak nahi pahunch paye. Internet check karein.",
        other_worker:
          "Is phone par doosri worker ka data hai. Pehle woh sign in karke sync karein, phir is phone se data hatayein.",
        unknown: "Sign in nahi ho paya. Thodi der baad koshish karein.",
      },
      conflictsTitle: "Do alag jaankari mili",
      conflictHelp: "Yeh record do jagah badla gaya. Kaunsa rakhna hai, aap chunein. Doosri copy history me rahegi.",
      mine: "Is phone par",
      theirs: "Cloud me",
      keepMine: "Is phone wala rakhein",
      keepTheirs: "Cloud wala rakhein",
      deletedCopy: "Mitaya gaya",
      sameValues: "Dikhne wali jaankari ek jaisi hai.",
      replaceBlocked: "Cloud se jude phone par sirf jodna (merge) ho sakta hai.",
    },
  },
  en: {
    store: {
      opening: "Opening your register…",
      openFailed:
        "The register on this phone could not be opened. Your data has not been deleted. Close other tabs and try again.",
      retry: "Try again",
      writeFailed: "The last change was not saved. Check the phone's storage and do it again.",
    },
    wipe: {
      unsynced: (n) =>
        `${n} ${n === 1 ? "change has" : "changes have"} not reached the cloud. Deleting loses ${n === 1 ? "it" : "them"} for good.`,
      cloudKept: "This removes data from this phone only. Copies already in the cloud stay there.",
      failed: "The data could not be deleted. Please try again.",
    },
    voice: {
      title: "Offline voice",
      mode: {
        offline: "Offline voice (on this phone)",
        online: "Online voice recognition",
        unavailable: "No internet – voice unavailable",
        manual: "Manual input",
      },
      offer: (n) => `After one ${n} MB download, voice works without internet. Wi-Fi is better for this.`,
      download: (n) => `Download (${n} MB)`,
      needsNet: "The first download needs internet.",
      downloading: (d, n) => `Downloading: ${d} / ${n} MB`,
      cancel: "Stop",
      installed: (n) => `Ready on this phone (${n} MB). It works without internet.`,
      remove: (l) => `${l}: remove offline voice`,
      notOffered: "Offline voice is not set up on this server. Online voice and typing work.",
      noMarathi: "There is no offline voice for Marathi yet. Please type while offline.",
      englishWeak: "Offline English is less accurate. Please check the text carefully.",
      packReady: "Your browser can recognise this language on the phone itself.",
      packOffer: "Your browser can download an offline pack for this language. It does not tell us the size.",
      packInstall: "Download the browser's pack",
      packLoading: "The browser is downloading the pack…",
      onlyDevice: "Keep my voice on this phone",
      onlyDeviceHelp: "Online recognition is never used. If there is no offline voice, please type.",
      note: "With online voice, the browser may send your speech to its own service. ASHA Saathi never saves recordings.",
      err: {
        network: "The download failed. Check the internet and try again.",
        checksum: "The file was damaged, so it was not kept. Please try again.",
        storage: "There is not enough space on the phone. Free some and try again.",
        insecure: "On this address (http) the browser cannot keep offline voice. Open it with https.",
      },
    },
    sync: {
      title: "ASHA Saathi cloud",
      savedHere: "Saved on this device",
      waiting: (n) => `Waiting for internet – ${n} to send`,
      syncing: "Syncing…",
      synced: "Synced to ASHA Saathi cloud",
      failed: "Sync failed – will retry",
      conflict: (n) => `${n} ${n === 1 ? "record needs" : "records need"} your review`,
      localOnly: "Demo data – only on this device",
      notConfigured: "Cloud sync not configured",
      notConfiguredHelp: "The app works fully. Everything is saved on this device.",
      signedOut: "Sign in for cloud sync",
      signedOutHelp:
        "Signing in uploads the real (non-demo) households, visits and follow-ups on this phone. The app also works without signing in.",
      signedInAs: (who) => `Signed in: ${who}`,
      lastSync: (when) => `Last sync: ${when}`,
      neverSynced: "Not synced yet",
      pendingCount: (n) => `${n} ${n === 1 ? "change" : "changes"} to send`,
      failedCount: (n) => `${n} ${n === 1 ? "change was" : "changes were"} refused by the cloud`,
      syncNow: "Sync now",
      retryFailed: "Send again",
      notGovernment: "This is not a submission to any government system.",
      email: "Email",
      password: "Password",
      signIn: "Sign in",
      signingIn: "Signing in…",
      signOut: "Sign out",
      signOutKeeps: "After signing out, the data stays on this phone and remains visible here.",
      removeToo: "Sign out and remove data from this phone",
      removeWarn: (n) =>
        n > 0
          ? `Stop: ${n} ${n === 1 ? "change is" : "changes are"} not in the cloud yet. Removing loses ${n === 1 ? "it" : "them"} for good.`
          : "All records will be removed from this phone. The cloud copy stays.",
      removeConfirm: "Yes, remove from this phone",
      cancel: "Keep",
      err: {
        bad_login: "The email or password is not correct.",
        network: "Could not reach the cloud. Check your internet.",
        other_worker:
          "This phone holds another worker's data. They must sign in and sync first, then remove it from this phone.",
        unknown: "Could not sign in. Please try again later.",
      },
      conflictsTitle: "Two different versions",
      conflictHelp:
        "This record was changed in two places. Choose which one to keep. The other copy stays in the history.",
      mine: "On this phone",
      theirs: "In the cloud",
      keepMine: "Keep this phone's",
      keepTheirs: "Keep the cloud's",
      deletedCopy: "Deleted",
      sameValues: "The visible details are the same.",
      replaceBlocked: "On a phone linked to the cloud, a backup can only be merged.",
    },
  },
  mr: {
    store: {
      opening: "तुमचे रजिस्टर उघडत आहे…",
      openFailed:
        "या फोनवरील रजिस्टर उघडता आले नाही. तुमचा डेटा हटवलेला नाही. इतर टॅब बंद करून पुन्हा प्रयत्न करा.",
      retry: "पुन्हा प्रयत्न करा",
      writeFailed: "शेवटचा बदल जतन झाला नाही. फोनची स्टोरेज तपासून पुन्हा करा.",
    },
    wipe: {
      unsynced: (n) => `${n} बदल अजून क्लाउडपर्यंत पोहोचलेले नाहीत. हटवल्यास ते कायमचे जातील.`,
      cloudKept: "फक्त या फोनवरील डेटा हटेल. क्लाउडमधील प्रत राहील.",
      failed: "डेटा हटवता आला नाही. पुन्हा प्रयत्न करा.",
    },
    voice: {
      title: "ऑफलाइन आवाज",
      mode: {
        offline: "ऑफलाइन आवाज (याच फोनवर)",
        online: "ऑनलाइन आवाज ओळख",
        unavailable: "इंटरनेट नाही – आवाज उपलब्ध नाही",
        manual: "लिहून भरा",
      },
      offer: (n) => `एकदा ${n} MB डाउनलोड केल्यावर आवाज इंटरनेटशिवाय चालेल. Wi-Fi असल्यास चांगले.`,
      download: (n) => `डाउनलोड करा (${n} MB)`,
      needsNet: "पहिल्या डाउनलोडसाठी इंटरनेट हवे.",
      downloading: (d, n) => `डाउनलोड होत आहे: ${d} / ${n} MB`,
      cancel: "थांबवा",
      installed: (n) => `या फोनवर तयार आहे (${n} MB). इंटरनेटशिवाय चालेल.`,
      remove: (l) => `${l}: ऑफलाइन आवाज हटवा`,
      notOffered: "या सर्व्हरवर ऑफलाइन आवाज सेट केलेली नाही. ऑनलाइन आवाज आणि लिहिणे चालते.",
      noMarathi: "मराठीसाठी ऑफलाइन आवाज अजून उपलब्ध नाही. ऑफलाइन असताना लिहून भरा.",
      englishWeak: "ऑफलाइन इंग्रजी आवाज कमी अचूक आहे. मजकूर नीट तपासा.",
      packReady: "तुमचा ब्राउझर ही भाषा याच फोनवर ओळखू शकतो.",
      packOffer: "तुमचा ब्राउझर या भाषेचा ऑफलाइन पॅक डाउनलोड करू शकतो. आकार ब्राउझर सांगत नाही.",
      packInstall: "ब्राउझरचा पॅक डाउनलोड करा",
      packLoading: "ब्राउझर पॅक डाउनलोड करत आहे…",
      onlyDevice: "माझा आवाज याच फोनवर ठेवा",
      onlyDeviceHelp: "ऑनलाइन आवाज ओळख कधीही वापरली जाणार नाही. ऑफलाइन आवाज नसल्यास लिहून भरा.",
      note: "ऑनलाइन आवाजात ब्राउझर तुमचा आवाज त्याच्या सेवेकडे पाठवू शकतो. ASHA Saathi रेकॉर्डिंग जतन करत नाही.",
      err: {
        network: "डाउनलोड झाले नाही. इंटरनेट तपासून पुन्हा करा.",
        checksum: "फाइल बरोबर आली नाही, म्हणून ठेवली नाही. पुन्हा करा.",
        storage: "फोनमध्ये जागा कमी आहे. जागा करून पुन्हा करा.",
        insecure: "या पत्त्यावर (http) ब्राउझर ऑफलाइन आवाज ठेवू शकत नाही. https ने उघडा.",
      },
    },
    sync: {
      title: "ASHA Saathi क्लाउड",
      savedHere: "या फोनवर जतन केले",
      waiting: (n) => `इंटरनेटची वाट पाहत आहे – ${n} बाकी`,
      syncing: "सिंक होत आहे…",
      synced: "ASHA Saathi क्लाउडमध्ये सिंक झाले",
      failed: "सिंक झाले नाही – पुन्हा प्रयत्न होईल",
      conflict: (n) => `${n} नोंदी तुम्ही तपासायला हव्यात`,
      localOnly: "डेमो डेटा – फक्त या फोनवर",
      notConfigured: "क्लाउड सिंक सेट केलेले नाही",
      notConfiguredHelp: "अ‍ॅप पूर्ण चालते. सर्व काही या फोनवर जतन होते.",
      signedOut: "क्लाउड सिंकसाठी साइन इन करा",
      signedOutHelp:
        "साइन इन केल्यावर या फोनवरील खरी (डेमो नसलेली) कुटुंबे, भेटी आणि फॉलो-अप क्लाउडमध्ये जातील. साइन इन न करताही अ‍ॅप चालते.",
      signedInAs: (who) => `साइन इन: ${who}`,
      lastSync: (when) => `शेवटचे सिंक: ${when}`,
      neverSynced: "अजून सिंक झालेले नाही",
      pendingCount: (n) => `${n} बदल पाठवायचे बाकी`,
      failedCount: (n) => `${n} बदल क्लाउडने स्वीकारले नाहीत`,
      syncNow: "आता सिंक करा",
      retryFailed: "पुन्हा पाठवा",
      notGovernment: "हे कोणत्याही सरकारी प्रणालीत सादर करणे नाही.",
      email: "ईमेल",
      password: "पासवर्ड",
      signIn: "साइन इन",
      signingIn: "साइन इन होत आहे…",
      signOut: "साइन आउट",
      signOutKeeps: "साइन आउट केल्यावरही डेटा या फोनवर राहील आणि इथे दिसेल.",
      removeToo: "साइन आउट करून या फोनवरील डेटा हटवा",
      removeWarn: (n) =>
        n > 0
          ? `थांबा: ${n} बदल अजून क्लाउडमध्ये नाहीत. हटवल्यास ते कायमचे जातील.`
          : "या फोनवरील सर्व नोंदी हटतील. क्लाउडमधील प्रत राहील.",
      removeConfirm: "हो, या फोनवरून हटवा",
      cancel: "राहू द्या",
      err: {
        bad_login: "ईमेल किंवा पासवर्ड बरोबर नाही.",
        network: "क्लाउडपर्यंत पोहोचता आले नाही. इंटरनेट तपासा.",
        other_worker:
          "या फोनवर दुसऱ्या कार्यकर्तीचा डेटा आहे. आधी त्यांनी साइन इन करून सिंक करावे, मग या फोनवरील डेटा हटवावा.",
        unknown: "साइन इन झाले नाही. थोड्या वेळाने प्रयत्न करा.",
      },
      conflictsTitle: "दोन वेगळ्या नोंदी सापडल्या",
      conflictHelp:
        "ही नोंद दोन ठिकाणी बदलली गेली. कोणती ठेवायची ते तुम्ही निवडा. दुसरी प्रत इतिहासात राहील.",
      mine: "या फोनवर",
      theirs: "क्लाउडमध्ये",
      keepMine: "या फोनवरील ठेवा",
      keepTheirs: "क्लाउडमधील ठेवा",
      deletedCopy: "हटवले",
      sameValues: "दिसणारी माहिती सारखीच आहे.",
      replaceBlocked: "क्लाउडशी जोडलेल्या फोनवर बॅकअप फक्त जोडता (merge) येतो.",
    },
  },
} satisfies Record<"hi" | "en" | "mr", OfflineCopy>;

export const OFFLINE_COPY: Record<AppLang, OfflineCopy> = {
  ...OFFLINE_BASE,
  kn: {
    ...OFFLINE_BASE.en,
    store: {
      opening: "ನಿಮ್ಮ ರಿಜಿಸ್ಟರ್ ತೆರೆಯುತ್ತಿದೆ…",
      openFailed: "ಈ ಫೋನ್‌ನಲ್ಲಿ ರಿಜಿಸ್ಟರ್ ತೆರೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ನಿಮ್ಮ ಡೇಟಾ ಅಳಿಸಿಲ್ಲ.",
      retry: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
      writeFailed: "ಬದಲಾವಣೆ ಉಳಿಸಲಾಗಲಿಲ್ಲ. ಫೋನ್ ಸ್ಟೋರೇಜ್ ಪರಿಶೀಲಿಸಿ.",
    },
    sync: {
      ...OFFLINE_BASE.en.sync,
      title: "ಕ್ಲೌಡ್ ಸಿಂಕ್",
      savedHere: "ಈ ಫೋನ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ",
      waiting: (n) => `${n} ಬದಲಾವಣೆಗಳು ಸಿಂಕ್ ಆಗಲು ಬಾಕಿ ಇವೆ`,
      syncing: "ಸಿಂಕ್ ಆಗುತ್ತಿದೆ…",
      synced: "ಸಿಂಕ್ ಆಗಿದೆ",
      failed: "ಸಿಂಕ್ ವಿಫಲವಾಗಿದೆ; ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಲಾಗುತ್ತದೆ",
      conflict: (n) => `${n} ವ್ಯತ್ಯಾಸ ಪರಿಶೀಲಿಸಬೇಕಾಗಿದೆ`,
      localOnly: "ಈ ಸಾಧನದಲ್ಲಿ ಮಾತ್ರ",
    },
  },
  hinglish: OFFLINE_BASE.hi,
};
