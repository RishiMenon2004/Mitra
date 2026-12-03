/* =====================================================================
   2. SCENARIOS DATA (8 MSME personas — easy to edit)
   Each scenario includes:
   - `context`: injected into MITRA_SYSTEM_PROMPT during Live AI Mode
   - `messages`: scripted playback sequence (always starts with Mitra!)
   ===================================================================== */
const SCENARIOS = [
  {
    id: 1,
    business: "Powerloom unit",
    place: "Erode, Tamil Nadu",
    language: "Tanglish ↔ EN",
    langBadge: "Switches live: English → Tanglish",
    user: "Senthil",
    curveball: null,
    flow: "Mitra opens in English → Senthil replies in Tanglish → Mitra switches to Tanglish, spots the Saturday salary gap, and drafts a polite reminder → Resolved when Murugan Textiles pays.",
    context: `Name: Senthil  ·  Honorific: none (use Senthil)  ·  Language: Tamil / Tanglish
Business: Powerloom unit, Erode, Tamil Nadu
Linked accounts: Karur Vysya Bank Current A/c (Account Aggregator)
Bank summary: Current balance ₹41,000. Weekly Saturday staff salary averages ₹68,000. Regular party Murugan Textiles usually pays ~₹52,000 every Thursday; nothing received yet this week.
GST summary: Regular GST filer, GSTR-3B up to date. Invoice to Murugan Textiles for ₹52,000 issued 9 days ago.
Loan: Active FlexiLoans working capital loan, EMI ₹18,500 due 10th of month (paid on time for 14 months), pre-approved top-up limit ₹2.5 lakh
RM: Deepa (online, 9:30 am – 6:30 pm)
Public data: None needed`,
    messages: [
      { from: "mitra", type: "template", text: "Vanakkam Senthil! Saturday staff salary ku munnadi unga account la oru mukkiyamaana vishayam irukku. Konjam paaklama?", time: "10:02" },
      { from: "user", type: "text", text: "Enna vishayam? Sollu", time: "10:05" },
      { from: "mitra", type: "text", text: "Oru chinna update Senthil. Saturday staff salary around ₹68,000 aagum, aana ippo account la ₹41,000 dhaan irukku.", time: "10:05" },
      { from: "mitra", type: "text", text: "Murugan Textiles usually Thursday kulla payment anuppuvanga, aana innikku varaikkum ₹52,000 credit aagala. Adhu dhaan gap.", time: "10:05" },
      { from: "user", type: "text", text: "Aama, indha thadava konjam late pannitanga", time: "10:06" },
      { from: "mitra", type: "text", text: "Parava illa, nadakkum! Avangalukku anuppa oru polite reminder ezhudhi tharattuma?", time: "10:06", buttons: ["Aama, ezhudhu", "Ippo vendaam"] },
      { from: "user", type: "text", text: "Aama, aana harsh ah irukka koodathu. Old party", time: "10:07" },
      { from: "mitra", type: "text", text: "Kavalai padathinga, romba friendly ah irukkum. Idho:", draft: "Vanakkam Murugan anna, business nalla pogudha? Last week fabric ₹52,000 pathi oru chinna reminder. Thursday kulla anuppina Saturday staff salary ku romba help ah irukkum. Nandri, Senthil.", time: "10:07" },
      { from: "user", type: "text", text: "Super, anupren", time: "10:08" },
      { from: "mitra", type: "text", text: "Done! Payment account la credit aanadhum udane message panren.", time: "10:08" },
      { type: "divider", text: "Wednesday" },
      { from: "mitra", type: "template", text: "Good news, Senthil! Murugan Textiles kitta irundhu ₹52,000 vandhuruchu. Saturday salary ku no tension.", time: "11:42" },
      { from: "user", type: "text", text: "Super. Thank you", time: "11:50" },
      { from: "mitra", type: "text", text: "Anytime Senthil! Next time Saturday tight ah irundhaalum, konjam munnadiye solren.", time: "11:50" }
    ]
  },
  {
    id: 2,
    business: "Tempo transporter",
    place: "Ludhiana, Punjab",
    language: "Punjabi · ਗੁਰਮੁਖੀ",
    langBadge: "Switches live: Hinglish → Punjabi (ਗੁਰਮੁਖੀ)",
    user: "Gurpreet ji",
    curveball: "Mitra guesses wrong",
    flow: "Mitra flags a ₹9,200 jump in diesel spend → Gurpreet switches to Gurmukhi script to correct Mitra's guess → Mitra mirrors in Gurmukhi and spots double fill-ups near the mandi.",
    context: `Name: Gurpreet Singh  ·  Honorific: ji  ·  Language: Punjabi
Business: Tempo transport (3 light commercial tempos), Ludhiana, Punjab
Linked accounts: HDFC Current A/c (Account Aggregator)
Bank summary: Current balance ₹1.18 lakh. Diesel UPI spend this month is ₹48,200 vs usual ₹39,000 (+₹9,200). 6 days this month show two separate fill-ups at Gill Filling Station near Grain Mandi (₹2,800–₹3,200 each).
GST summary: Composition / GTA exempt
Loan: Active FlexiLoans business loan, EMI ₹24,000 due 5th (on time), pre-approved limit ₹3 lakh
RM: Harpreet (online)
Public data: Punjab diesel price rose ₹1.40/litre this month (~₹1,500 impact on usual volume)`,
    messages: [
      { from: "mitra", type: "template", text: "Sat Sri Akal Gurpreet ji! Iss mahine diesel da kharch thoda zyada lag reha hai. Dekhna chahoge?", time: "09:15" },
      { from: "user", type: "text", text: "Haan ji, ki hoya?", time: "09:18" },
      { from: "mitra", type: "text", text: "Iss mahine diesel te ₹48,200 kharch ho gaye ne. Usually tussi ₹39,000 de aas-paas rehnde ho.", time: "09:18" },
      { from: "mitra", type: "text", text: "Punjab ch diesel thoda mehenga hoya, par oh sirf ₹1,500 da farak hai. Ki iss mahine trips zyada lagge?", time: "09:19", buttons: ["Haan, extra trips", "ਨਹੀਂ, ਓਹੀ ਟ੍ਰਿਪ ਸੀ"] },
      { from: "user", type: "text", text: "ਨਹੀਂ, ਓਹੀ ਟ੍ਰਿਪ ਸੀ। ਤਾਂ ਹੀ ਪੁੱਛ ਰਿਹਾ ਹਾਂ", time: "09:21" },
      { from: "mitra", type: "text", text: "ਓਹ, ਮੇਰਾ ਅੰਦਾਜ਼ਾ ਗਲਤ ਸੀ, ਮਾਫ਼ ਕਰਨਾ ਜੀ! ਮੈਂ ਦੁਬਾਰਾ ਚੈੱਕ ਕਰਦਾ ਹਾਂ।", time: "09:21" },
      { from: "mitra", type: "text", text: "ਜ਼ਿਆਦਾ ਖਰਚ 6 ਦਿਨਾਂ ਵਿੱਚ ਹੋਇਆ ਹੈ ਜਿੱਥੇ ਮੰਡੀ ਵਾਲੇ ਗਿੱਲ ਪੰਪ ਤੇ ਇੱਕੋ ਦਿਨ ਦੋ ਵਾਰ ਡੀਜ਼ਲ ਪਵਾਇਆ ਗਿਆ। ਕੀ ਕੋਈ ਟੈਂਪੋ ਜ਼ਿਆਦਾ ਡੀਜ਼ਲ ਖਾ ਰਿਹਾ ਹੈ?", time: "09:22" },
      { from: "user", type: "text", text: "ਇੱਕੋ ਦਿਨ ਦੋ ਵਾਰ? ਉਹ ਤਾਰੀਖਾਂ ਭੇਜੋ", time: "09:24" },
      { from: "mitra", type: "text", text: "ਜ਼ਰੂਰ ਜੀ। 4, 9, 12, 16, 19 ਅਤੇ 22 ਤਾਰੀਖ ਨੂੰ ਸ਼ਾਮ 7 ਤੋਂ 9 ਵਜੇ ਦੇ ਵਿਚਕਾਰ, ਲਗਭਗ ₹2,900 ਹਰ ਵਾਰ। ਮੈਨੂੰ ਸਿਰਫ਼ UPI ਪੇਮੈਂਟ ਦਿਸਦੀ ਹੈ, ਟੈਂਪੋ ਨੰਬਰ ਨਹੀਂ।", time: "09:24" },
      { from: "user", type: "text", text: "ਉਹ ਰਾਤ ਵਾਲਾ ਰੂਟ ਹੈ। ਅੱਜ ਹੀ ਮਾਈਲੇਜ ਬੁੱਕ ਚੈੱਕ ਕਰਦਾ ਹਾਂ", time: "09:26" },
      { from: "mitra", type: "text", text: "ਬਹੁਤ ਵਧੀਆ ਗੁਰਪ੍ਰੀਤ ਜੀ। ਮੈਂ ਇਸ ਹਫ਼ਤੇ ਪੰਪ ਦੇ ਖਰਚੇ ਤੇ ਨਜ਼ਰ ਰੱਖਾਂਗਾ, ਜੇ ਫਿਰ ਇੱਕੋ ਦਿਨ ਦੋ ਵਾਰ ਡੀਜ਼ਲ ਪਿਆ ਤਾਂ ਦੱਸ ਦਿਆਂਗਾ।", time: "09:26" }
    ]
  },
  {
    id: 3,
    business: "Event caterer",
    place: "Warangal, Telangana",
    language: "Telugu · తెలుగు",
    langBadge: "Voice notes + Telugu (తెలుగు) switch",
    user: "Kavitha garu",
    curveball: "Big booking cancelled",
    flow: "Voice-note season planning for wedding rush → Kavitha switches to Telugu script when her biggest order postpones → Mitra recalculates in Telugu without pushing credit.",
    context: `Name: Kavitha  ·  Honorific: garu  ·  Language: Telugu
Business: Event catering, Warangal, Telangana
Linked accounts: SBI Current A/c (Account Aggregator)
Bank summary: Current balance ₹1.45 lakh. Last wedding season (Nov–Dec) upfront spend on groceries, gas & helpers was ~₹2.8 lakh before client balances arrived.
GST summary: Regular GST, filings current
Loan: Active FlexiLoans loan, EMI ₹16,200 due 12th (on time), pre-approved limit ₹2 lakh
RM: Srinivas (online)
Public data: Telangana wedding peak dates Nov 14 – Dec 10`,
    messages: [
      { from: "mitra", type: "template", text: "Namaskaram Kavitha garu! Wedding season starts in 3 weeks, and I checked your account balance for you. Want to look at it together?", time: "16:10" },
      { from: "user", type: "voice", duration: "0:14", transcript: "Yes Mitra, I have four weddings booked next month, including a big 800-plate reception. I think I'll need around ₹2.5 lakh upfront for rations and staff." },
      { from: "mitra", type: "voice", duration: "0:11", transcript: "Busy month ahead! Right now your account has about ₹1.45 lakh, so if advances come in late, we'd have a gap of roughly ₹1 lakh." },
      { from: "mitra", type: "voice", duration: "0:09", transcript: "Have any of the four families paid their advance yet, or is that still coming in?" },
      { from: "user", type: "text", text: "ఒక బాధాకరమైన విషయం మిత్రా. ఆ 800-ప్లేట్ పెళ్లి ఫిబ్రవరికి వాయిదా పడింది", time: "16:15" },
      { from: "mitra", type: "text", text: "అయ్యో కవిత గారు, అంత పెద్ద ఆర్డర్ వాయిదా పడితే నిజంగా బాధగా ఉంటుంది.", time: "16:15" },
      { from: "mitra", type: "text", text: "మిగిలిన మూడు పెళ్లిళ్ల లెక్క ఒకసారి చూద్దాం. ఆ మూడింటికి ముందుగా ఎంత ఖర్చు అవుతుంది?", time: "16:16" },
      { from: "user", type: "text", text: "మూడింటికి కలిపి సుమారు ₹1.3 lakh అవుతుంది", time: "16:17" },
      { from: "mitra", type: "text", text: "అదొక్కటి ఊరట కవిత గారు. మీ అకౌంట్‌లో ఉన్న ₹1.45 lakh తో ₹1.3 lakh సులభంగా సరిపోతుంది, అదనపు లోన్ అవసరం లేదు.", time: "16:17" },
      { from: "mitra", type: "text", text: "మిగిలిన అడ్వాన్స్‌లు వచ్చాయో లేదో 10వ తారీఖున మళ్ళీ గుర్తు చేయమంటారా?", time: "16:18", buttons: ["అవును, 10న గుర్తు చేయి", "నేనే మెసేజ్ చేస్తాను"] },
      { from: "user", type: "text", text: "అవును, 10న గుర్తు చేయి", time: "16:19" },
      { from: "mitra", type: "text", text: "సరే కవిత గారు! 10వ తారీఖున మీ బ్యాలెన్స్ చూసి మెసేజ్ చేస్తాను.", time: "16:19" }
    ]
  },
  {
    id: 4,
    business: "Auto workshop",
    place: "Indore, Madhya Pradesh",
    language: "Hindi · हिन्दी",
    langBadge: "Native Hindi (हिन्दी) + Photo notice",
    user: "Rajesh ji",
    curveball: "GST notice scare",
    flow: "Full Hindi (Devanagari) flow: Mitra flags GST due date → Rajesh sends a photo of a scary GST office notice → Mitra reassures him first ('fine nahi hai'), explains clearly, points to his CA.",
    context: `Name: Rajesh Sharma  ·  Honorific: ji  ·  Language: Hindi
Business: Two-wheeler & car repair workshop, Indore, Madhya Pradesh
Linked accounts: Bank of Baroda Current A/c (Account Aggregator)
Bank summary: Current balance ₹84,000. Monthly spare parts purchases ~₹1.1 lakh.
GST summary: Regular quarterly filer. GSTR-3B due on the 20th. One supplier invoice from August (₹42,000) shows a mismatch between GSTR-2B and claimed ITC.
Loan: Active FlexiLoans loan, EMI ₹11,800 due 15th (on time), pre-approved limit ₹1.5 lakh
RM: Amit (online)
Public data: GST ASMT-10 is a scrutiny intimation for mismatch, not a penalty order; 30 days to reply via portal.`,
    messages: [
      { from: "mitra", type: "template", text: "नमस्ते राजेश जी! मित्र की तरफ से ज़रूरी बात: आपका GST रिटर्न 20 तारीख तक भरना है और एक चीज़ देखनी है। क्या अभी बात कर सकते हैं?", time: "11:05" },
      { from: "user", type: "text", text: "अच्छा हुआ आपने मैसेज किया। आज GST ऑफिस से एक चिट्ठी आई है, डर लग रहा है कि कोई जुर्माना न हो", time: "11:09" },
      { from: "mitra", type: "text", text: "घबराइए मत राजेश जी, उसकी एक साफ फोटो भेजिए। साथ में देख लेते हैं।", time: "11:09" },
      { from: "user", type: "photo", caption: "GST ऑफिस का नोटिस (ASMT-10)", time: "11:11" },
      { from: "mitra", type: "text", text: "पहले अच्छी खबर: यह कोई जुर्माना नहीं है।", time: "11:11" },
      { from: "mitra", type: "text", text: "इसमें बस यह पूछा है कि अगस्त में आपने जो टैक्स क्रेडिट लिया था, वह आपके स्पेयर पार्ट्स सप्लायर के भरे हुए बिल से करीब ₹7,500 ज्यादा दिख रहा है। जवाब देने के लिए 30 दिन का समय है।", time: "11:12" },
      { from: "user", type: "text", text: "ओह शुक्र है! अब मुझे क्या करना होगा?", time: "11:13" },
      { from: "mitra", type: "text", text: "यह फोटो और अगस्त के पार्ट्स वाले बिल अपने CA को भेज दीजिए। वे GST पोर्टल पर छोटा सा जवाब भेज देंगे या सप्लायर से जांच कर लेंगे।", time: "11:13" },
      { from: "mitra", type: "text", text: "मैं टैक्स सलाह नहीं दे सकता, इसलिए CA जी ही इसे सही से बंद करेंगे। क्या अगले मंगलवार याद दिला दूं कि उन्होंने जवाब भेज दिया?", time: "11:14", buttons: ["हां, अगले मंगलवार", "नहीं, अभी कॉल करता हूं"] },
      { from: "user", type: "text", text: "हां, अगले मंगलवार", time: "11:15" },
      { from: "mitra", type: "text", text: "पक्का राजेश जी! मंगलवार सुबह आपको मैसेज कर दूंगा।", time: "11:15" }
    ]
  },
  {
    id: 5,
    business: "Neighbourhood clinic",
    place: "Mysuru, Karnataka",
    language: "Kanglish ↔ EN",
    langBadge: "Switches live: English → Kanglish → English",
    user: "Dr. Meenakshi",
    curveball: "Cash blind spot",
    flow: "Mitra checks in in English → Dr. Meenakshi replies in Kanglish about cash patients → Mitra mirrors in Kanglish → Dr. Meenakshi switches back to English for ECG affordability → Mitra switches back cleanly.",
    context: `Name: Dr. Meenakshi  ·  Honorific: Dr.  ·  Language: Kannada / English
Business: General practice & diagnostics clinic, Mysuru, Karnataka
Linked accounts: Canara Bank Current A/c (Account Aggregator)
Bank summary: Current balance ₹2.1 lakh. Average monthly bank surplus after rent & nurse salaries is ~₹55,000 (cash receipts not visible). This week's UPI deposits are ₹14,000 vs usual ₹26,000.
GST summary: Healthcare services exempt
Loan: Active FlexiLoans equipment loan, EMI ₹14,000 due 7th (18 months clean record), pre-approved limit ₹4 lakh
RM: Kavya (online)
Public data: Illustrative equipment EMI for ₹1.8 lakh over 24 months at ~18% p.a. is roughly ₹9,000/month`,
    messages: [
      { from: "mitra", type: "template", text: "Namaskara Dr. Meenakshi! I noticed a change in your clinic's bank deposits this week that I wanted to check with you. Free for a quick look?", time: "18:30" },
      { from: "user", type: "text", text: "Hi Mitra, yella ok na?", time: "18:34" },
      { from: "mitra", type: "text", text: "Ee week UPI deposits sumaru ₹14,000 bandide, usual aagi ₹26,000 irutte. Clinic swalpa quiet itta, illa cash collection jasthi na?", time: "18:34" },
      { from: "user", type: "text", text: "Actually tumba busy ittu! Senior citizens ella cash kottaru ee week", time: "18:36" },
      { from: "mitra", type: "text", text: "Oh super, busy week antha keli khushi aaythu! Nanage Canara Bank account mathra kaansutte, so cash collection kaansalla.", time: "18:36" },
      { from: "user", type: "text", text: "Also wanted to ask, can I afford a new ECG machine for ₹1.8 lakh?", time: "18:38" },
      { from: "mitra", type: "text", text: "Fair question! On a rough 2-year loan, ₹1.8 lakh works out to an EMI of about ₹9,000 a month. That's a rough estimate, the exact offer comes from FlexiLoans.", time: "18:38" },
      { from: "mitra", type: "text", text: "From your bank account alone, you usually have about ₹55,000 left each month after rent, staff salary and your current ₹14,000 EMI. So ₹9,000 looks very comfortable.", time: "18:39" },
      { from: "mitra", type: "text", text: "You also have a ₹4 lakh pre-approved limit if you ever want to explore it. No need to decide now, want me to ask your RM Kavya to share exact terms?", time: "18:39", buttons: ["Yes, ask Kavya", "Not right now"] },
      { from: "user", type: "text", text: "Not right now, let me check with two dealers first", time: "18:41" },
      { from: "mitra", type: "text", text: "Makes total sense. Message me whenever you have the final quote and we can re-check the numbers.", time: "18:41" }
    ]
  },
  {
    id: 6,
    business: "Spice & food unit",
    place: "Nashik, Maharashtra",
    language: "Marathi · मराठी",
    langBadge: "Switches live: Hinglish/Marathi → मराठी",
    user: "Farhan ji",
    curveball: "One-buyer risk",
    flow: "Mitra celebrates a strong month in Marathi-English → gently flags 65% dependency on one party → Farhan switches to Marathi Devanagari for PMFME subsidy details → Mitra answers in Marathi.",
    context: `Name: Farhan  ·  Honorific: ji  ·  Language: Marathi / Hinglish
Business: Packaged spice & masala unit, Nashik, Maharashtra
Linked accounts: Axis Bank Current A/c (Account Aggregator)
Bank summary: Current balance ₹1.92 lakh. Last month inflows ₹6.4 lakh (highest in 6 months!). ₹4.15 lakh (~65%) came from one party: Mahalaxmi Traders.
GST summary: Regular GST, Udyam registration status unknown (must ask)
Loan: Active FlexiLoans loan, EMI ₹22,000 due 10th (on time), pre-approved limit ₹3.5 lakh
RM: Snehal (online)
Public data: PMFME scheme gives 35% credit-linked subsidy (up to ₹10 lakh) for micro food processing units with Udyam & FSSAI registration.`,
    messages: [
      { from: "mitra", type: "template", text: "Namaskar Farhan ji! Last month cha hisaab ready aahe, aani sales madhe ek mahatvachi goshta disli. Saangu ka?", time: "13:05" },
      { from: "user", type: "text", text: "Haha thanks! Festive orders khoop heavy hote", time: "13:08" },
      { from: "mitra", type: "text", text: "Last month account madhe around ₹6.4 lakh aale, April nantar cha best month! 🎉", time: "13:08" },
      { from: "mitra", type: "text", text: "Ek chhoti goshta disli: tyaatle around ₹4.15 lakh ekach party, Mahalaxmi Traders kadun aale. Mhanje almost 65% sales.", time: "13:09" },
      { from: "user", type: "text", text: "Ho barobar, tyanni sagla garam masala stock ghetla. Kahi problem aahe ka?", time: "13:11" },
      { from: "mitra", type: "text", text: "Aaj kahi problem nahi, fakt lakshat thevnya sarkha aahe. Kadhi tyancha payment late zhala tar cash tight hou shakte.", time: "13:11" },
      { from: "user", type: "text", text: "बरोबर आहे. मला खरं तर रिटेल दुकानांसाठी एक छोटा पाउच-पॅकिंग मशीन घ्यायचं आहे", time: "13:13" },
      { from: "mitra", type: "text", text: "छान प्लॅन आहे फरहान जी! तुम्हाला सरकारच्या PMFME योजनेत फूड-प्रोसेसिंग मशीनवर 35% सबसिडी मिळू शकते.", time: "13:13" },
      { from: "mitra", type: "text", text: "एक छोटा प्रश्न, कारण हे तुमच्या डेटामध्ये दिसत नाही: तुमच्याकडे उद्यम (Udyam) रजिस्ट्रेशन आणि FSSAI लायसन्स दोन्ही आहेत का?", time: "13:14", buttons: ["हो, दोन्ही आहेत", "फक्त FSSAI आहे", "अजून नाही"] },
      { from: "user", type: "text", text: "हो, दोन्ही आहेत", time: "13:15" },
      { from: "mitra", type: "text", text: "उत्तम, तुम्ही PMFME पोर्टलवर अर्ज करू शकता. मी तुमच्या वतीने अर्ज करू शकत नाही, पण लागणाऱ्या कागदपत्रांची छोटी यादी पाठवू का?", time: "13:15" }
    ]
  },
  {
    id: 7,
    business: "Garment wholesaler",
    place: "Surat, Gujarat",
    language: "Gujarati · ગુજરાતી",
    langBadge: "Native Gujarati (ગુજરાતી) + RM handoff",
    user: "Ramesh ji",
    curveball: "EMI stress → RM handoff",
    flow: "Full Gujarati (native script) flow: EMI reminder → Ramesh shares his stress about pending Diwali bills → Mitra calms him with his 16-month clean record and hands off to Priya (RM) in Gujarati.",
    context: `Name: Ramesh Patel  ·  Honorific: ji  ·  Language: Gujarati
Business: Saree & garment wholesale, Surat, Gujarat
Linked accounts: ICICI Current A/c (Account Aggregator)
Bank summary: Current balance ₹28,000. Two regular parties owe ~₹1.1 lakh from Diwali billing.
GST summary: Regular GST, active
Loan: Active FlexiLoans loan, EMI ₹42,000 due on the 5th (4 days away). Clean 16-month repayment track record; never missed an EMI. Pre-approved limit ₹5 lakh.
RM: Priya (online right now, available until 6:30 pm)
Public data: None`,
    messages: [
      { from: "mitra", type: "template", text: "નમસ્તે રમેશ જી! મિત્ર તરફથી જરૂરી વાત: તમારો ₹42,000 નો EMI 5 તારીખે આવી રહ્યો છે અને ખાતાનું બેલેન્સ થોડું ઓછું દેખાય છે. શું આપણે સાથે મળીને જોઈ શકીએ?", time: "14:20" },
      { from: "user", type: "text", text: "મિત્ર, બહુ ટેન્શન થાય છે. બે પાર્ટીના દિવાળીના બિલ હજી આવ્યા નથી, ખાતામાં ફક્ત ₹28,000 છે", time: "14:24" },
      { from: "mitra", type: "text", text: "સમજી શકું છું રમેશ જી, આ ખરેખર ચિંતાનો સમય છે. શાંતિથી સાથે મળીને રસ્તો કાઢીએ.", time: "14:24" },
      { from: "mitra", type: "text", text: "પહેલી વાત, EMI 5 તારીખે છે એટલે હજી ચાર દિવસ બાકી છે. અને તમે સતત 16 EMI સમયસર ભર્યા છે, એનો બહુ મોટો ફરક પડે છે.", time: "14:25" },
      { from: "user", type: "text", text: "શું તારીખ 5 દિવસ આગળ થઈ શકે? મારા પૈસા 9 તારીખ સુધીમાં આવી જશે", time: "14:26" },
      { from: "mitra", type: "text", text: "હું પોતે EMI તારીખ બદલી શકતો નથી, પણ તમારા RM આમાં મદદ કરી શકે છે. હું પ્રિયા જી ને આ જ ચેટમાં જોડી રહ્યો છું.", time: "14:27" },
      { from: "mitra", type: "text", text: "તેમણે આપણી આખી વાત વાંચી લીધી છે, એટલે તમારે ફરી સમજાવવું નહીં પડે. તે આજે જ તમને અહીં મેસેજ કરશે.", time: "14:27" },
      { type: "divider", text: "2:41 pm" },
      { from: "rm", name: "Priya, FlexiLoans RM", type: "text", text: "નમસ્તે રમેશ જી, હું પ્રિયા, FlexiLoans માંથી. મિત્ર એ તમારા દિવાળીના બાકી પેમેન્ટ વિશે જણાવ્યું.", time: "14:41" },
      { from: "rm", name: "Priya, FlexiLoans RM", type: "text", text: "તમારો રેકોર્ડ બહુ સારો છે, એટલે 5 તારીખ પહેલાં આપણે સારો વિકલ્પ જોઈ લઈશું. સાંજે 4 વાગ્યે 5 મિનિટ વાત થઈ શકે?", time: "14:41", buttons: ["હા, 4 વાગ્યે કોલ કરો", "6 વાગ્યા પછી ચાલશે"] },
      { from: "user", type: "text", text: "હા, 4 વાગ્યે કોલ કરો. તમારા બંનેનો ખૂબ આભાર", time: "14:43" }
    ]
  },
  {
    id: 8,
    business: "Tailoring & boutique",
    place: "Siliguri, West Bengal",
    language: "Benglish ↔ বাংলা",
    langBadge: "Switches live: Benglish → বাংলা (Bengali)",
    user: "Ananya",
    curveball: "Comparing loan offers",
    flow: "Ananya replies in Benglish about 4 Juki machines → Mitra compares the two loan offers in Benglish → Ananya switches to Bengali script → Mitra closes warmly in Bengali with zero push.",
    context: `Name: Ananya  ·  Honorific: none (use Ananya)  ·  Language: Bengali
Business: Tailoring & ethnic boutique (6 tailors), Siliguri, West Bengal
Linked accounts: HDFC Current A/c (Account Aggregator)
Bank summary: Current balance ₹96,000. Monthly net surplus ~₹42,000 after staff salary & shop rent.
GST summary: Below threshold (unregistered)
Loan: Active FlexiLoans loan, EMI ₹9,500 due 18th (on time), pre-approved top-up limit ₹1.5 lakh
RM: Ritu (online)
Public data: Offer A: ₹1 lakh @ 24 months, EMI ₹5,100 (total ₹1,22,400). Offer B: ₹1 lakh @ 12 months, EMI ₹9,200 (total ₹1,10,400).`,
    messages: [
      { from: "mitra", type: "template", text: "Nomoshkar Ananya! Puja-r por masher hisheb ready, ar ebar haate bhalo taka becheche. Hisheb ta dekhben na next plan korbo?", time: "17:02" },
      { from: "user", type: "text", text: "Nomoshkar! Haan, ektu shanti pelam. 4-te Juki machine nebo bhabchi", time: "17:06" },
      { from: "mitra", type: "text", text: "Bhalo plan! 4-te machine mane boro step. Quote niye niyechen ki?", time: "17:06" },
      { from: "user", type: "text", text: "Around ₹1 lakh total. Ekjon 2 years er jonno ₹5,100 EMI bolche, arekjon 1 year er jonno ₹9,200. Konta bhalo hobe?", time: "17:08" },
      { from: "mitra", type: "text", text: "Simple bhabe dekhi. 2-year offer e monthly EMI halka, ₹5,100, kintu total dite hobe around ₹1.22 lakh.", time: "17:08" },
      { from: "mitra", type: "text", text: "1-year offer e total porbe around ₹1.10 lakh, mane roughly ₹12,000 kom. Kintu proti mashe ₹9,200 account theke jabe.", time: "17:09" },
      { from: "mitra", type: "text", text: "Rent, staff salary ar apnar current ₹9,500 EMI er por mashe around ₹42,000 bache. Duto-i fit hobe, tai apni comfortable EMI chan na ₹12,000 save korte chan, sheta apnar choice.", time: "17:09" },
      { from: "user", type: "text", text: "এত সুন্দর করে বোঝানোর জন্য ধন্যবাদ! ১ বছরে ₹12,000 বাঁচানোই ভালো হবে", time: "17:11" },
      { from: "mitra", type: "text", text: "একদম ঠিক সিদ্ধান্ত! সাইন করার আগে প্রসেসিং ফি আছে কিনা একটু দেখে নেবেন। চাইলে FlexiLoans-এ আপনার ₹1.5 lakh প্রি-অ্যাপ্রুভড লিমিট আছে, তুলনা করার জন্য দেখতে পারেন, কোনো চাপ নেই।", time: "17:11", buttons: ["FlexiLoans অফার দেখবো", "এখন ঠিক আছে"] }
    ]
  }
];
