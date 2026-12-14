/**
 * words.ts – How Roman-script words are written for an Indian voice. Read in Roman letters, a Hindi
 * voice says "karein" or "visit" as if it were spelling English, which is what sounds foreign.
 * Covers every Roman word in the app's Hindi copy (there is a test for that) and common names.
 */

const pairs = (text: string): Array<[string, string]> => {
  const t = text.trim().split(/\s+/);
  const out: Array<[string, string]> = [];
  for (let i = 0; i + 1 < t.length; i += 2) out.push([t[i], t[i + 1]]);
  return out;
};

/** Hindi written in Roman letters. */
const HINDI = `
kr क्र aate आते status स्थिति box बॉक्स tick टिक unhe उन्हें nakli नकली bhejna भेजना budhvar बुधवार chhupa छुपा guruvar गुरुवार kise किसे kripaya कृपया mangalvar मंगलवार menu मेनू niji निजी note नोट ravivar रविवार saamaanya सामान्य sampark संपर्क shanivar शनिवार shukravar शुक्रवार somvar सोमवार vyakti व्यक्ति batayenge बताएँगे bheja भेजा chhupayein छुपाएँ dekhna देखना doon दूँ joda जोड़ा join जॉइन karwana करवाना kendra केंद्र map मैप mukhiya मुखिया options विकल्प pooch पूछ queue सूची rakhne रखने sa सा same वही script लिपि tulna तुलना verify जाँच zaroori ज़रूरी devanagari देवनागरी
birth बर्थ breast ब्रेस्ट bujurg बुज़ुर्ग cervical सर्वाइकल chahein चाहें chhoota छूटा clinical क्लिनिकल danger डेंजर dekhiye देखिए divyang दिव्यांग eligible एलिजिबल faisla फ़ैसला gopniya गोपनीय gopniyata गोपनीयता growth ग्रोथ high हाई hinglish हिंग्लिश imaandaari ईमानदारी jaanchiye जाँचिए kishor किशोर leprosy कुष्ठ machhar मच्छर malaria मलेरिया mansik मानसिक matri मातृ menstrual मासिक nasha नशा navjaat नवजात niyojan नियोजन oral ओरल outbreak प्रकोप parivaar परिवार poshan पोषण prasav प्रसव rog रोग samagri सामग्री samajik सामाजिक sankramak संक्रामक stanpan स्तनपान sterilisation नसबंदी suraksha सुरक्षा suvidhayein सुविधाएँ aahar आहार aata आता account अकाउंट adherence नियमितता alert अलर्ट andaaza अंदाज़ा bachi बची badges बैज barrier रुकावट bharenge भरेंगे bharta भरता bharte भरते boli बोली cancer कैंसर chalne चलने chalte चलते chhoote छूटे concern चिंता couple दंपति diagnosis डायग्नोसिस dikhengi दिखेंगी dikhta दिखता dikhti दिखती dwara द्वारा facility केंद्र har हर health हेल्थ hygiene स्वच्छता ilaj इलाज jaata जाता jagrukta जागरूकता kadam कदम kariye करिए karyakartaon कार्यकर्ताओं khaane खाने kholta खोलता lagaya लगाया lakshan लक्षण mat मत mental मानसिक milne मिलने mobilisation एकजुटता mobilization एकजुटता mukti मुक्ति nirantarta निरंतरता nirbhar निर्भर nirnay निर्णय niyam नियम notifications सूचनाएँ palliative पैलिएटिव patch पैच pehchan पहचान poocha पूछा preparedness तैयारी private निजी public पब्लिक rajya राज्य rakhta रखता rehti रहती risk रिस्क rokh रोक safai सफ़ाई sahayata सहायता samadhan समाधान sankat संकट sarvopari सर्वोपरि shabdon शब्दों signs संकेत spacing अंतर suchna सूचना support सहायता taareekhein तारीखें taiyari तैयारी tham थाम timeline टाइमलाइन turant तुरंत upasthiti उपस्थिति upri ऊपरी value वैल्यू vargikaran वर्गीकरण vitaran वितरण waqt वक़्त yogyata योग्यता
hai है hain हैं ho हो hoon हूँ hun हूँ hua हुआ hui हुई hue हुए huye हुए hota होता hoti होती hote होते hona होना hone होने honi होनी hogi होगी hoga होगा tha था thi थी the थे
nahi नहीं nahin नहीं haan हाँ han हाँ na ना ji जी
ka का ki की ke के ko को se से me में mein में par पर pe पे tak तक ne ने aur और ya या to तो bhi भी hi ही jo जो ki की
is इस in इन isi इसी isse इससे isliye इसलिए iska इसका iski इसकी iske इसके ise इसे us उस use उसे un उन uska उसका uski उसकी uske उसके unke उनके yeh यह ye ये yah यह woh वह wo वो wahi वही yahi यही yahin यहीं yahan यहाँ wahan वहाँ
main मैं maine मैंने mera मेरा meri मेरी mere मेरे mujhe मुझे hum हम humein हमें hamein हमें aap आप aapka आपका aapki आपकी aapke आपके aapko आपको aapne आपने apna अपना apni अपनी apne अपने khud खुद
kya क्या kab कब kaun कौन kaunsa कौनसा kaunsi कौनसी kaunse कौनसे kis किस kisi किसी kiske किसके kiska किसका kisko किसको kahan कहाँ kahani कहानी kaise कैसे kyon क्यों kyun क्यों kitna कितना kitni कितनी kitne कितने koi कोई kuch कुछ kul कुल
emergency इमरजेंसी aaj आज kal कल parso परसों parson परसों ab अब abhi अभी phir फिर fir फिर pehle पहले pehla पहला pehli पहली baad बाद baar बार tab तब jab जब tabhi तभी hamesha हमेशा kabhi कभी der देर jald जल्द jaldi जल्दी
din दिन hafte हफ्ते hafta हफ्ता mahina महीना mahine महीने saal साल samay समय taareekh तारीख tareekh तारीख taareekhon तारीखों subah सुबह shaam शाम raat रात suprabhat सुप्रभात shubh शुभ sandhya संध्या
naya नया naye नए nayi नई nai नई purana पुराना purane पुराने purani पुरानी agla अगला agli अगली agle अगले pichhla पिछला pichhli पिछली pichhle पिछले pichli पिछली aakhri आखिरी aakhiri आखिरी doosra दूसरा doosri दूसरी doosre दूसरे dusri दूसरी dusra दूसरा
ek एक do दो teen तीन char चार chaar चार paanch पाँच chhah छह chhe छह saat सात aath आठ nau नौ das दस dono दोनों saatva सातवाँ saatve सातवें aathva आठवाँ nauva नौवाँ
ghar घर photo फ़ोटो database डेटाबेस sadasya सदस्य gharon घरों parivar परिवार gaon गाँव gaav गाँव mohalla मोहल्ला mahila महिला maa माँ baccha बच्चा bachcha बच्चा bacha बच्चा bacche बच्चे bachche बच्चे shishu शिशु navjat नवजात naam नाम umar उम्र umr उम्र jagah जगह paas पास
kaam काम kam कम zyada ज़्यादा thoda थोड़ा thodi थोड़ी bahut बहुत poora पूरा poore पूरे poori पूरी pura पूरा adhoori अधूरी adhoora अधूरा adhoore अधूरे saara सारा saari सारी saare सारे sab सब sabhi सभी alag अलग saath साथ bina बिना sirf सिर्फ khali खाली khaali खाली bhara भरा bhari भरी baaki बाकी
karna करना karni करनी karne करने karein करें karen करें karo करो kar कर karke करके karta करता karti करती karte करते karta करता kiya किया kiye किए kijiye कीजिए karwayein करवाएँ karun करूँ
bol बोल bolo बोलो boliye बोलिए bolein बोलें bolna बोलना bolne बोलने bolte बोलते bolkar बोलकर bolenge बोलेंगे bola बोला batao बताओ bataiye बताइए batayein बताएँ batana बताना bataya बताया batata बताता keh कह kaha कहा kahein कहें
sun सुन suna सुना suni सुनी sunna सुनना sunni सुननी sunein सुनें suniye सुनिए sunai सुनाई sunaiye सुनाइए sunaayein सुनाएँ sunaa सुना sunao सुनाओ
likh लिख likha लिखा likhi लिखी likhe लिखे likhna लिखना likhein लिखें likhiye लिखिए likhkar लिखकर likhwayein लिखवाएँ padh पढ़ padhi पढ़ी padhkar पढ़कर padhti पढ़ती poochho पूछो poocho पूछो poochh पूछ poochhna पूछना poochega पूछेगा poochenge पूछेंगे poochein पूछें poochta पूछता sawaal सवाल sawal सवाल jawab जवाब
dekh देख dekha देखा dekhein देखें dekhne देखने dekhkar देखकर dikh दिख dikhao दिखाओ dikha दिखा dikhega दिखेगा dikhegi दिखेगी dikhenge दिखेंगे dikhne दिखने khoj खोज khojein खोजें chun चुन chuna चुना chunein चुनें
khol खोल kholo खोलो kholein खोलें kholkar खोलकर khul खुल khuli खुली khulega खुलेगा band बंद shuru शुरू shuruaati शुरुआती chalu चालू jaari जारी chal चल chala चला chale चले chalo चलो chali चली chalti चलती chalta चलता chalega चलेगा chalegi चलेगी chalata चलाता chalayein चलाएँ ruk रुक ruko रुको ruki रुकी ruken रुकें rukein रुकें rokein रोकें rokiye रोकिए dabao दबाओ dabayein दबाएँ dabakar दबाकर
ja जा jaana जाना jana जाना jaane जाने jao जाओ jaao जाओ jaaye जाए jaaye जाए jaayein जाएँ jaiye जाइए jata जाता jaati जाती jaate जाते jate जाते jayega जाएगा jayegi जाएगी jayenge जाएँगे jayengi जाएँगी jaayengi जाएँगी gaya गया gayi गई gaye गए aa आ aana आना aane आने aaya आया aayi आई aaye आए aayegi आएगी aayega आएगा wapas वापस pahunch पहुँच pahunche पहुँचे pahunchi पहुँची
raha रहा rahi रही rahe रहे rehna रहना rehne रहने rahega रहेगा rahegi रहेगी rahiye रहिए reh रह rakha रखा rakhi रखी rakhna रखना rakhein रखें
de दे di दी do दो dein दें dena देना diya दिया diye दिए dijiye दीजिए deta देता le ले lein लें lena लेना liya लिया liye लिए lijiye लीजिए laayein लाएँ laakar लाकर lana लाना bhej भेज bhejein भेजें bhejne भेजने mil मिल mila मिला mile मिले mili मिली paye पाए paya पाया sakta सकता sakti सकती sakte सकते saka सका saki सकी chahiye चाहिए chahti चाहती chahte चाहते chahta चाहता
ban बन bana बना bane बने bani बनी banana बनाना banane बनाने banakar बनाकर banao बनाओ banayein बनाएँ banaya बनाया banna बनना banne बनने banega बनेगा jod जोड़ jodi जोड़ी jodein जोड़ें jodna जोड़ना jodne जोड़ने jud जुड़ juda जुड़ा jude जुड़े judi जुड़ी jodo जोड़ो
badal बदल badla बदला badle बदले badlo बदलो badlein बदलें badalna बदलना badalne बदलने badalkar बदलकर badalti बदलती badalte बदलते badlav बदलाव sudhar सुधार sudhaar सुधार sudhara सुधारा
hat हट hata हटा hatana हटाना hatane हटाने hataya हटाया hatayein हटाएँ hatega हटेगा mit मिट mita मिटा mitana मिटाना mitane मिटाने mitaane मिटाने mitaya मिटाया mitayein मिटाएँ mitegi मिटेगी nikal निकल nikali निकली nikalein निकालें chhod छोड़ chhodein छोड़ें chhooti छूटी kho खो radd रद्द
chuka चुका chuki चुकी chuke चुके beet बीत beeta बीता beeti बीती bharna भरना bharein भरें bharo भरो bharega भरेगा bharegi भरेगी lag लग laga लगा lagi लगी lage लगे lagna लगना badho बढ़ो badhein बढ़ें aage आगे upar ऊपर neeche नीचे
tay तय baare बारे agali अगली sabit साबित jama जमा kai कई sahi सही galat गलत theek ठीक thik ठीक kharab खराब behtar बेहतर asli असली pakka पक्का pakki पक्की saaf साफ़ safe सेफ़ surakshit सुरक्षित taiyaar तैयार taiyar तैयार aise ऐसे aisa ऐसा aisi ऐसी jaise जैसे jaisi जैसी jaisa जैसा waise वैसे waisa वैसा wala वाला wale वाले wali वाली saki सकी tarah तरह tarika तरीका shabaash शाबाश
samajh समझ samajhna समझना samajhne समझने samajhein समझें pata पता yaad याद dhyan ध्यान madad मदद koshish कोशिश ummeed उम्मीद intezaar इंतज़ार ijazat इजाज़त sambhaal संभाल nazar नज़र dikkat दिक्कत wajah वजह kaaran कारण hisaab हिसाब baat बात baatein बातें haal हाल haath हाथ haq हक
awaaz आवाज़ aawaz आवाज़ awaz आवाज़ aawaaz आवाज़ bhasha भाषा bhaasha भाषा hindi हिंदी marathi मराठी angrezi अंग्रेज़ी shabd शब्द vaakya वाक्य uchhaaran उच्चारण pehchaan पहचान pehchanein पहचानें jaankari जानकारी udaharan उदाहरण
daura दौरा daure दौरे mulaakat मुलाकात mulaqat मुलाक़ात darj दर्ज sarkari सरकारी sarkar सरकार swasthya स्वास्थ्य swaasthya स्वास्थ्य samudayik सामुदायिक karyakram कार्यक्रम yojna योजना yojana योजना seva सेवा sevaein सेवाएँ sanstha संस्था chikitsa चिकित्सा salah सलाह raay राय seemayein सीमाएँ sthiti स्थिति action एक्शन anusar अनुसार andaza अंदाज़ा uplabdh उपलब्ध
garbh गर्भ garbhavastha गर्भावस्था garbhvati गर्भवती jaanch जाँच jaanchi जाँची wajan वज़न vajan वज़न kilo किलो gram ग्राम goli गोली goliyan गोलियाँ dawai दवाई dava दवा taapmaan तापमान tapmaan तापमान bukhar बुखार khansi खाँसी dast दस्त ulti उल्टी doodh दूध pi पी peela पीला peeli पीली pilapan पीलापन naabhi नाभि pus पस garam गरम pair पैर dheele ढीले rona रोना kamzor कमज़ोर kamzori कमज़ोरी chhaati छाती dhansna धँसना aankh आँख aankhen आँखें twacha त्वचा tambaku तंबाकू sharab शराब khate खाते khaate खाते peete पीते kamar कमर dil दिल aspatal अस्पताल delivery डिलीवरी teeka टीका teeke टीके tike टीके teekakaran टीकाकरण bimari बीमारी bimar बीमार khoon खून sir सिर sar सर dard दर्द sujan सूजन sans साँस saans साँस khurak खुराक khana खाना pani पानी paani पानी aam आम maaf माफ़ namaste नमस्ते namaskar नमस्कार dhanyavaad धन्यवाद dhanyawad धन्यवाद shukriya शुक्रिया kripya कृपया dobara दोबारा
hil हिल pet पेट dhundhla धुंधला dikhna दिखना soojan सूजन jhatke झटके chakkar चक्कर lete लेते dikhayein दिखाएँ karenge करेंगे gaadi गाड़ी kisne किसने jahan जहाँ isme इसमें sehat सेहत marij मरीज़ jayein जाएँ dikhaya दिखाया rehte रहते ruka रुका rehta रहता likhne लिखने sabse सबसे yadav यादव
`;

/** English and medical words the way they are said in India. */
const ENGLISH = `
visit विज़िट visits विज़िट record रिकॉर्ड records रिकॉर्ड register रजिस्टर registers रजिस्टर follow फ़ॉलो up अप ups अप followup फ़ॉलो-अप followups फ़ॉलो-अप entries एंट्रीज़ entry एंट्री live लाइव out आउट chat चैट phone फ़ोन app ऐप save सेव saved सेव्ड backup बैकअप cloud क्लाउड internet इंटरनेट online ऑनलाइन offline ऑफ़लाइन sync सिंक synced सिंक data डेटा file फ़ाइल files फ़ाइलें list लिस्ट screen स्क्रीन dashboard डैशबोर्ड households हाउसहोल्ड household हाउसहोल्ड programme प्रोग्राम programmes प्रोग्राम programs प्रोग्राम referral रेफ़रल referrals रेफ़रल diary डायरी guide गाइड voice वॉइस mic माइक microphone माइक्रोफ़ोन
download डाउनलोड update अपडेट updated अपडेट install इंस्टॉल browser ब्राउज़र chrome क्रोम edge एज server सर्वर engine इंजन code कोड version वर्ज़न system सिस्टम network नेटवर्क wi वाई wifi वाई-फ़ाई fi फ़ाई mb एमबी pdf पीडीएफ़ json जेसन whatsapp व्हाट्सऐप drive ड्राइव email ईमेल password पासवर्ड https एचटीटीपीएस http एचटीटीपी address एड्रेस memory मेमोरी storage स्टोरेज persistent परसिस्टेंट
sign साइन login लॉगिन log लॉग user यूज़र home होम print प्रिंट copy कॉपी paste पेस्ट edit एडिट delete डिलीट restore रिस्टोर reset रीसेट clear क्लियर cancel कैंसल confirm कन्फ़र्म check चेक checkup चेकअप checklist चेकलिस्ट filter फ़िल्टर search सर्च select सिलेक्ट form फ़ॉर्म forms फ़ॉर्म field फ़ील्ड fields फ़ील्ड type टाइप input इनपुट tap टैप tabs टैब button बटन lock लॉक bar बार allow अलाउ permission परमिशन try ट्राई pass पास fail फ़ेल test टेस्ट set सेट size साइज़ only ओनली not नॉट recorded रिकॉर्डेड read रीड view व्यू text टेक्स्ट history हिस्ट्री profile प्रोफ़ाइल preview प्रीव्यू layout लेआउट layouts लेआउट format फ़ॉर्मेट detail डिटेल details डिटेल date डेट day डे today टुडे tomorrow टुमॉरो next नेक्स्ट last लास्ट start स्टार्ट stop स्टॉप pause पॉज़ ready रेडी pending पेंडिंग overdue ओवरड्यू due ड्यू completed कम्प्लीटेड complete कम्प्लीट schedule शेड्यूल scheduled शेड्यूल्ड agenda एजेंडा reading रीडिंग recording रिकॉर्डिंग recognition रिकग्निशन replay रीप्ले transcript ट्रांसक्रिप्ट corrections करेक्शन narration नैरेशन narrations नैरेशन simulated सिम्युलेटेड demo डेमो prototype प्रोटोटाइप digital डिजिटल privacy प्राइवेसी guarantee गारंटी service सर्विस worker वर्कर medical मेडिकल draft ड्राफ़्ट load लोड merge मर्ज pack पैक device डिवाइस english इंग्लिश loan लोन card कार्ड appointment अपॉइंटमेंट village विलेज new न्यू hello हैलो ok ओके okay ओके yes यस no नो of ऑफ़ by बाय and एंड your योर for फ़ॉर five फ़ाइव
pregnancy प्रेगनेंसी pregnant प्रेगनेंट newborn न्यूबॉर्न weight वेट blood ब्लड pressure प्रेशर sugar शुगर iron आयरन folic फ़ॉलिक calcium कैल्शियम hemoglobin हीमोग्लोबिन haemoglobin हीमोग्लोबिन temperature टेम्परेचर fever फ़ीवर vaccine वैक्सीन vaccines वैक्सीन vaccination वैक्सीनेशन immunisation इम्यूनाइज़ेशन immunization इम्यूनाइज़ेशन penta पेंटा pentavalent पेंटावेलेंट rota रोटा polio पोलियो vitamin विटामिन dose डोज़ test टेस्ट hospital हॉस्पिटल doctor डॉक्टर nurse नर्स clinic क्लिनिक medicine मेडिसिन tablet टैबलेट tablets टैबलेट pad पैड general जनरल illness इलनेस newborns न्यूबॉर्न screening स्क्रीनिंग report रिपोर्ट meeting मीटिंग session सेशन
monday मंडे tuesday ट्यूज़डे wednesday वेडनेसडे thursday थर्सडे friday फ़्राइडे saturday सैटरडे sunday संडे
refer रेफ़र page पेज slip स्लिप number नंबर ambulance एम्बुलेंस limit लिमिट mode मोड
asha आशा saathi साथी aadhaar आधार ayushman आयुष्मान anganwadi आंगनवाड़ी
`;

/** Names of people and places that spelling alone does not settle (Rani is रानी, Ramesh is रमेश). */
const NAMES = `
sunita सुनीता kamla कमला kamala कमला pooja पूजा puja पूजा rani रानी radha राधा sita सीता seeta सीता geeta गीता gita गीता meena मीना mina मीना rekha रेखा lata लता asha आशा usha उषा nisha निशा anita अनीता kavita कविता savita सविता sarita सरिता babita बबीता mamta ममता mamata ममता sangita संगीता sangeeta संगीता laxmi लक्ष्मी lakshmi लक्ष्मी parvati पार्वती saraswati सरस्वती durga दुर्गा anjali अंजलि priya प्रिया neha नेहा ritu रितु suman सुमन seema सीमा sima सीमा shanti शांति maya माया munni मुन्नी guddi गुड्डी champa चंपा pushpa पुष्पा manju मंजू sanju संजू anju अंजू kiran किरण jyoti ज्योति bharti भारती aarti आरती arti आरती deepa दीपा dipa दीपा renu रेनू poonam पूनम punam पूनम sapna सपना sonam सोनम swati स्वाति vandana वंदना archana अर्चना kalpana कल्पना shobha शोभा nirmala निर्मला urmila उर्मिला sharda शारदा fatima फ़ातिमा salma सलमा shabnam शबनम rukhsana रुख़साना nasreen नसरीन ayesha आयशा
ram राम ramesh रमेश suresh सुरेश mahesh महेश rajesh राजेश mukesh मुकेश dinesh दिनेश raju राजू rahul राहुल rohit रोहित amit अमित anil अनिल sunil सुनील vijay विजय ajay अजय sanjay संजय ravi रवि mohan मोहन sohan सोहन arjun अर्जुन aarav आरव vivaan विवान krishna कृष्णा shyam श्याम deepak दीपक manoj मनोज ashok अशोक vinod विनोद baby बेबी
devi देवी kumari कुमारी kumar कुमार sharma शर्मा verma वर्मा varma वर्मा singh सिंह yadav यादव gupta गुप्ता patel पटेल patil पाटील pawar पवार jadhav जाधव shinde शिंदे more मोरे khan ख़ान ansari अंसारी begum बेगम bibi बीबी bano बानो bai बाई das दास mishra मिश्रा tiwari तिवारी pandey पांडे chauhan चौहान thakur ठाकुर rathore राठौर rao राव reddy रेड्डी gowda गौड़ा naik नाइक joshi जोशी kulkarni कुलकर्णी deshmukh देशमुख
rampur रामपुर kishanpur किशनपुर sitapur सीतापुर shivpur शिवपुर nagar नगर gram ग्राम tola टोला basti बस्ती delhi दिल्ली mumbai मुंबई pune पुणे nagpur नागपुर patna पटना jaipur जयपुर lucknow लखनऊ bhopal भोपाल indore इंदौर bengaluru बेंगलुरु bangalore बैंगलोर mysuru मैसूरु
`;

/** Later entries win, so a Hindi reading always beats the English one for the same letters. */
export const SPOKEN_WORDS: ReadonlyMap<string, string> = new Map([
  ...pairs(NAMES),
  ...pairs(ENGLISH),
  ...pairs(HINDI),
]);
/** Names win when the word is written as a name in the middle of a sentence. */
export const SPOKEN_NAMES: ReadonlyMap<string, string> = new Map(pairs(NAMES));

const LETTERS: Record<string, string> = Object.fromEntries(
  pairs(
    "a ए b बी c सी d डी e ई f एफ़ g जी h एच i आई j जे k के l एल m एम n एन o ओ p पी q क्यू r आर s एस t टी u यू v वी w डब्ल्यू x एक्स y वाई z ज़ेड"
  )
);
export const spellOut = (word: string) => Array.from(word.toLowerCase(), (c) => LETTERS[c] ?? "").join(" ").trim();

/* ── Any other name, by its spelling ───────────────────────────────────── */

const CONSONANTS: Record<string, string> = Object.fromEntries(
  pairs(
    "ksh क्ष chh छ ch च sh श kh ख gh घ th थ dh ध ph फ bh भ jh झ gy ग्य ck क k क g ग j ज t त d द n न p प b ब m म y य r र l ल v व w व s स h ह z ज़ f फ़ q क c क x क्स"
  )
);
/** [after a consonant, at the start] */
const VOWELS: Record<string, [string, string]> = {
  aa: ["ा", "आ"], ee: ["ी", "ई"], ii: ["ी", "ई"], oo: ["ू", "ऊ"], uu: ["ू", "ऊ"], ai: ["ै", "ऐ"], au: ["ौ", "औ"], ou: ["ौ", "औ"],
  a: ["", "अ"], i: ["ि", "इ"], u: ["ु", "उ"], e: ["े", "ए"], o: ["ो", "ओ"],
};
const FINAL: Record<string, string> = { a: "ा", i: "ी", u: "ू" };

/** Roman letters to Devanagari by rule: "Shivkali" → शिवकली. Good enough for a name nobody listed. */
export function byRule(word: string): string {
  let rest = word.toLowerCase().replace(/[^a-z]/g, "");
  const place = rest.match(/^(.{3,})(pur|nagar|ganj|wadi|gaon|garh)$/);
  if (place) {
    const ends: Record<string, string> = { pur: "पुर", nagar: "नगर", ganj: "गंज", wadi: "वाड़ी", gaon: "गाँव", garh: "गढ़" };
    return (SPOKEN_NAMES.get(place[1]) ?? byRule(place[1])) + ends[place[2]];
  }
  let out = "";
  let previous: string | null = null; // the consonant just written, still waiting for its vowel
  const take = (table: object) => [3, 2, 1].map((n) => rest.slice(0, n)).find((s) => s && s in table);
  while (rest) {
    const vowel = take(VOWELS);
    if (vowel) {
      rest = rest.slice(vowel.length);
      out += previous ? (!rest && FINAL[vowel]) || VOWELS[vowel][0] : VOWELS[vowel][1];
      previous = null;
      continue;
    }
    const c = take(CONSONANTS);
    if (!c) {
      rest = rest.slice(1);
      continue;
    }
    rest = rest.slice(c.length);
    const beforeConsonant = rest !== "" && !/^[aeiouyrlvwh]/.test(rest);
    if ((c === "n" && beforeConsonant && out && !rest.startsWith("n")) || (c === "m" && /^[pb]/.test(rest) && out)) {
      out += "ं";
      previous = null;
      continue;
    }
    // Joined letters only where Hindi joins them; elsewhere the silent "a" does the work (कमला).
    const joins =
      previous !== null &&
      (previous === c || c === "r" || c === "y" || (previous === "r" && c !== "h") || (previous === "s" && /^(t|k|p|w|v|m|n|th)$/.test(c)));
    out += (joins ? "्" : "") + CONSONANTS[c];
    previous = c;
  }
  return out;
}

/** The same sounds in Kannada letters: both alphabets share one Unicode layout. */
export function toKannada(devanagari: string): string {
  const shifted = Array.from(devanagari.normalize("NFD").replace(/़/g, "").replace(/ॅ/g, "े").replace(/ॉ/g, "ा").replace(/ऑ/g, "आ").replace(/ऍ/g, "ए").replace(/ँ/g, "ं"), (ch) => {
    const code = ch.charCodeAt(0);
    return code >= 0x0900 && code <= 0x0963 ? String.fromCharCode(code + 0x380) : ch;
  }).join("");
  // A Kannada reader says the "a" that Hindi drops at the end of a word.
  return shifted.replace(/([\u0c95-\u0cb9])(?=$|[\s,.?!-])/g, "$1್");
}
