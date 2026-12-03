
// Per-turn language cue: tell the model which script the latest message uses so it
// follows the user's hops (English ↔ Hindi ↔ Hinglish ...) instead of the earlier language.
function detectScript(text) {
  const scripts = [
    ["Devanagari (Hindi/Marathi)", /[\u0900-\u097F]/g], ["Bengali", /[\u0980-\u09FF]/g],
    ["Gurmukhi (Punjabi)", /[\u0A00-\u0A7F]/g], ["Gujarati", /[\u0A80-\u0AFF]/g],
    ["Tamil", /[\u0B80-\u0BFF]/g], ["Telugu", /[\u0C00-\u0C7F]/g], ["Kannada", /[\u0C80-\u0CFF]/g], ["Malayalam", /[\u0D00-\u0D7F]/g],
    ["Latin", /[A-Za-z]/g]
  ];
  let best = null, bestCount = 0;
  for (const [name, re] of scripts) {
    const n = (text.match(re) || []).length;
    if (n > bestCount) { best = name; bestCount = n; }
  }
  return best;
}

// Words Indians drop into Hindi/Tamil/etc. sentences unchanged. A message made only of
// these (plus numbers, amounts and punctuation) says nothing about which language to use.
const LANGUAGE_NEUTRAL_TERMS = new Set([
  "gst", "gstin", "gstr", "gstr1", "gstr3b", "emi", "emis", "upi", "ca", "pan", "kyc", "itr", "tds", "tcs",
  "msme", "udyam", "cibil", "nbfc", "rbi", "neft", "rtgs", "imps", "atm", "otp", "ifsc", "od", "cc",
  "loan", "loans", "bank", "cash", "invoice", "bill", "bills", "credit", "limit", "interest", "rate",
  "tax", "return", "notice", "payment", "balance", "statement", "account", "subsidy", "scheme",
  "ok", "okay", "ok.", "hmm", "hm", "flexiloans", "mitra", "rs", "inr", "lakh", "lakhs", "crore", "k"
]);

function isLanguageNeutral(text) {
  const tokens = text.toLowerCase().split(/[\s,.!?;:()\/'"-]+/).filter(Boolean);
  if (!tokens.length) return false;
  return tokens.every((t) => LANGUAGE_NEUTRAL_TERMS.has(t) || /^[₹$]?[\d.,]+[k%]?$/.test(t) || /^[\p{Emoji}\p{P}\p{S}]+$/u.test(t));
}

// Common romanized words per Indian language, so "mujhe loan chahiye" or "naaku loan kavali"
// is recognised as an English + Indian-language mix, not plain English. Words that are also
// everyday English (to, do, me, pan, menu, emi ...) are left out on purpose.
const ROMANIZED_LANGUAGE_WORDS = {
 Hindi: "hai hain tha thi hoon hun mujhe muhje mujhko mera meri mere mereko humko hame hamein aap aapka aapki aapke tum tumhara " +
 "mera meri karta karti raha rahe gaya gayi diya diye liya hua hui hue bola kaha karu karun karoon dekho dekhna paisa paise kaam dukaan dukan chalata chalati chalate sakta sakti sakte hoga hogi milega mila nahi kuch sab koi kab tak baad pehle wapas " +
 "kya kyu kyun kaise kaisa kitna kitne kitni kab kahan kaun chahiye chahte karo karna kar karke karenge kariye dena dedo lena " +
 "nahin nhi haan accha acha achha theek thik sahi bhai bhaiya yaar abhi aaj rupaye bahut bohot thoda zyada " +
 "aur lekin ka ke mein bhi wala wali bata batao samjha samajh pata chalega chalo dhanyavaad shukriya namaste",
 Tamil: "enna enga epdi eppadi evlo evvalavu illai irukku iruku venum vendam panna pannunga pannren sollunga solla " +
 "peru enoda ennoda unga ungaluku ungalukku avanga avaru avan aval la oru rendu naal aachu aagudhu aaguthu panni pannalam panren panreenga pannittu kudunga kudu kudukkala kudukala vechirukken vechiruken vandhu varala vandhuchu poi pogudhu illa illai kitta kita panam kaasu thaan dhaan sari seriya pesalam pesunga vela velai kadai ippo inniki naalaiku nalla periya chinna yen " +
 "naan neenga unga enakku enaku romba konjam seri aama vanakkam nandri paaru paakalam theriyum theriyala",
 Telugu: "enti emiti ela ekkada eppudu entha nenu naaku naku meeru miru kavali kaavali ledu undi unnaru unnara chesta cheyandi " +
 "naa peru mee meeku vallu vaadu aame okati rendu rojulu ayyindi ayyindhi chestunna chestunnanu cheyali ivvaledu ivvatledu raledu vachindi vastundi dabbulu dabbu kottu ippudu repu ninna manchi pedda chinna maatladadam matladukundam " +
 "cheppandi chala chaala baagundi bagundi avunu sare andi garu ivvandi kaadu emaindi",
 Kannada: "yenu hege hegide yelli yaake yake eshtu naanu nanage nimma neevu nivu beku beda ide idhe maadi madi helri " +
 "nanna hesaru nimage avaru avanu ondu eradu dina aaytu aagide maadtini maadi kodi kottilla bandilla banthu duddu hana angadi eega naale ivattu chennagi dodda chikka maathadona " +
 "gottilla swalpa tumba chennagide haudu houdu sakkath banni",
 Marathi: "aahe ahe kay kasa kashi mala majha mazha maza tumhi tumcha tumchi kiti pahije hoil karaycha sanga bagha " +
 "maza majhe naav tumcha ek divas zale jhale karto kartoy deta dila nahi aala yeil paise dukan aaj udya chan mothe lahan bolu boluya " +
 "ata aata mhanje ani zala jhala karto kartoy hota nako",
 Bengali: "ami amar amake tumi tomar apni apnar keno kothay kemon koto lagbe korbo korte hobe hoye bolun achhe ache " +
 "amar naam tomake apnake ekta dui din holo hoyeche korchi korechi dilo deyni dichhe ashe ashchhe taka poisa dokan ekhon kal aaj bhalo boro choto boli " +
 "nei bhalo onek taka dada didi kintu",
 Gujarati: "che chhe shu kem kemcho majama mane maru mari tamaru tame tamne kevi ketla ketlu joie joiye karvu nathi " +
 "maru naam tamaro ek divas thaya thayu karu karish aapyu aapya nathi aavyu aavse paisa dukan kale aaje saras motu nanu vaat " +
 "saru aavjo",
 Punjabi: "tusi tussi tuhada tuhanu mainu sanu kiven kidda kithe kinna kinne chahida haige haiga veere paaji praji " +
 "mera naa tuhade ikk din hoye hoya karda karde ditta dite nahi aaya aauga paise dukaan hun kal ajj vadiya vadda chhota gall dasso dass " +
 "karda kardi karde kamm kam vich sadda saada ohna hunda hundi ghatt vadh " +
 "changa gal karde kardo oye",
 Malayalam: "enthu engane evide ethra njan enikku ningal ningalude venam venda undu cheyyam cheyyu parayu sheri alle " +
 "ente peru ningal ningalkku avar avan aval oru randu divasam maasam aayi aayittu und undu kittiyilla kittiyittilla tharanund tharam tharamo tharu ezhuthi ayakkan ayakkam kodukkan enikk enikku alla ille aanu cheyyam cheyyanam pattum venel ivide avide kure valare nalla ippo innu naale paisa kada kadayil sughamano " +
 "aano kollam chetta chechi pinne mathi"
 };
const ROMANIZED_SETS = Object.fromEntries(
  Object.entries(ROMANIZED_LANGUAGE_WORDS).map(([lang, words]) => [lang, new Set(words.split(/\s+/).filter(Boolean))])
);

// Returns the Indian language whose romanized words appear most, or null for plain English.
function detectRomanizedIndian(text) {
  const tokens = text.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  let best = null, bestCount = 0;
  for (const [lang, set] of Object.entries(ROMANIZED_SETS)) {
    const n = tokens.filter((t) => set.has(t)).length;
    if (n > bestCount) { best = lang; bestCount = n; }
  }
  return best;
}

const MIX_NAMES = { hinglish: "Hindi", tanglish: "Tamil", tenglish: "Telugu", kanglish: "Kannada", manglish: "Malayalam", benglish: "Bengali" };
const ENGLISH_FUNCTION_WORDS = new Set(("the a an is are am was were i i'm im you he she it we they my your his her our their me him us them " +
  "this that these those what who where when why how which can could will would should do does did have has had to of in on at for " +
  "from with and or but not no yes please thanks thank hi hello just so if about there here want need tell give").split(" "));

// Romanized Indian language of the latest message. A message the word lists don't recognise
// ("En peru Murugan, Erode la powerloom vechirukken") keeps the mix the user was already writing in,
// as long as it has a few words and none of them are plain English ones like "the", "is", "my".
function romanizedLanguageOf(recentTexts) {
  const [text = "", ...prev] = recentTexts;
  const direct = detectRomanizedIndian(text);
  if (direct) return direct;
  const tokens = text.toLowerCase().split(/[^a-z']+/).filter(Boolean);
  if (!tokens.length || tokens.some((t) => ENGLISH_FUNCTION_WORDS.has(t))) return null;
  // A name or a word or two ("Nasir", "Jaipur", "ok done") isn't a language switch: keep the
  // romanized mix the user wrote just before it.
  if (tokens.length < 3) {
    const p = prev[0] || "";
    if (detectScript(p) !== "Latin") return null;
    return MIX_NAMES[(p.trim().toLowerCase().match(/^[a-z]+/) || [""])[0]] || detectRomanizedIndian(p) || null;
  }
  for (const p of prev.slice(0, 3)) {
    if (detectScript(p) !== "Latin") return null;
    const named = MIX_NAMES[(p.trim().toLowerCase().match(/^[a-z]+/) || [""])[0]];
    const lang = named || detectRomanizedIndian(p);
    if (lang) return lang;
    if (p.toLowerCase().split(/[^a-z']+/).some((t) => ENGLISH_FUNCTION_WORDS.has(t))) return null;
  }
  return null;
}

function buildLanguageCue(text, prevTexts = []) {
  const script = detectScript(text);
  let hint;
  if (!script) {
    hint = "The latest message has no words (emoji, number or image only): reply in the language of the user's previous message.";
  } else if (/^(english|hinglish|hindi|tanglish|tamil|tenglish|telugu|kanglish|kannada|marathi|bengali|bangla|benglish|gujarati|punjabi|malayalam|manglish)\b[\s\w]{0,30}$/i.test(text.trim())) {
    hint = `The user is choosing a language by name ("${text}"): from now on reply in exactly that language (for a mix like Hinglish/Tanglish, use that romanized mix in Latin script; for a plain Indian language name, use its native script).`;
  } else if (isLanguageNeutral(text)) {
    hint = `The latest message ("${text}") contains only business terms, acronyms or amounts that Indians use inside every language (GST, EMI, UPI, loan ...), so it is NOT a language switch: keep replying in the same language and script as your previous reply.`;
  } else if (script === "Latin" && romanizedLanguageOf([text, ...prevTexts])) {
    const lang = romanizedLanguageOf([text, ...prevTexts]);
    hint = `The latest message looks like ${lang} mixed with English, written in English letters (romanized ${lang}). Reply in that same romanized ${lang} + English mix in Latin script, matching how much English they use: NOT plain English and NOT native script. If it is actually a different Indian language, mirror that language's romanized mix instead.`;
  } else if (script === "Latin") {
    hint = "The latest message looks like plain English. Reply in plain English ONLY, in every bubble: no Hindi or other Indian-language words or phrases (no \"ji\", \"aaj\", \"bataiye\", \"chahiye\"), even if their name, city or business sounds Indian (e.g. \"I run a kirana store in Indore\" gets a fully English reply). A single word, name or place like \"germany\" or \"Rahul\" is also English. Only if the message clearly contains romanized Indian-language sentences (Hinglish, Tanglish, Tenglish, etc.) mirror that mix in Latin script instead. Do NOT use any native script.";
  } else {
    hint = `The latest message is written in ${script} script: reply in that same language and script, keeping any English words they mixed in.`;
  }
  return `\n[Language: The user can hop between English and any Indian language, or a mix of English with any Indian language, at any time, and the language they picked earlier does NOT lock the chat. Follow ONLY their latest message. ${hint} Only full sentences in a non-Indian foreign language (French/German/etc.) get a polite English reply. Output ONLY the final WhatsApp message text: never describe the user's message, never explain your rules, never write Draft reply or notes.]`;
}

// If the user wrote in a native Indian script but the reply came back in a different
// script (e.g. Gujarati answered in Devanagari), ask the model once more to rewrite it.
// Greetings Mitra must not repeat once the chat has started (the opening template already said Namaste).
const GREETING_START = /^(?:namaste|namaskar|namaskaar|namaskara|namaskaram|nomoshkar|vanakkam|sat\s*sri\s*akal|hello|hi|hey|नमस्ते|नमस्कार|வணக்கம்|నమస్కారం|నమస్తే|ನಮಸ್ಕಾರ|નમસ્તે|ਸਤ ਸ੍ਰੀ ਅਕਾਲ|নমস্কার|നമസ്കാരം)(?:\s*(?:ji|जी))?(?![\p{L}\p{M}])[\s,!.।]*/iu;
// "ji" in each script, for languages where it is not the natural honorific.
const JI_NATIVE = { Tamil: "ஜி", Telugu: "జీ|జి", Kannada: "ಜೀ|ಜಿ", Malayalam: "ജി" };
const NO_JI_ROMANIZED = new Set(["Tamil", "Telugu", "Kannada", "Malayalam"]);

// Last-mile fixes the model keeps slipping on, done in code so they never reach the user:
// 1. no "Namaste/Vanakkam/Hi" at the start of a mid-chat Mitra reply
// 2. no "-ji" for Tamil, Telugu, Kannada, Malayalam or English speakers (anna/garu/chetta or just the name)
function polishReply(text, messages) {
  let out = text;
  const recent = typedUserTexts(messages);
  const chatStarted = messages.some((m) => m.role === "assistant");
  if (chatStarted && !state.activeRM && !/^\s*\[RM:/i.test(out)) {
    let stripped = out.replace(GREETING_START, "");
    if (stripped.trim() && stripped !== out) {
      // "Vanakkam Selvi. Madurai..." would leave "Selvi." on its own: make it "Selvi, Madurai..."
      stripped = stripped.replace(/^([^\s.!?,:]+(?:\s+[^\s.!?,:]+){0,2})[.!]\s+(\S+)/u, (m, name, next) => {
        if (/^(dr|mr|mrs|ms|st)$/i.test(name)) return m;
        const lower = /^(great|good|nice|thanks|thank|sure|ok|okay|that|this|so|how|what|it|its|it's|glad|happy|lovely|wonderful)$/i.test(next.replace(/[^\p{L}']/gu, ""));
        return `${name}, ${lower ? next.charAt(0).toLowerCase() + next.slice(1) : next}`;
      });
      out = stripped.charAt(0).toUpperCase() + stripped.slice(1);
    }
  }
  const want = detectScript(recent[0] || "");
  const userWords = new Set(recent.slice(0, 6).join(" ").split(/[\s,.!?।]+/).filter((w) => w.length > 1).map((w) => w.toLowerCase()));
  if (JI_NATIVE[want]) {
    const ji = JI_NATIVE[want];
    out = out.replace(new RegExp(`\\s+(?:${ji})(?![\\p{L}\\p{M}])`, "gu"), "");
    out = out.replace(new RegExp(`([\\p{L}\\p{M}]+?)(?:${ji})(?![\\p{L}\\p{M}])`, "gu"), (m, stem) => (userWords.has(stem.toLowerCase()) ? stem : m));
  } else if (want === "Latin" && !isLanguageNeutral(recent[0] || "")) {
    const lang = romanizedLanguageOf(recent);
    if (!lang || NO_JI_ROMANIZED.has(lang)) {
      out = out.replace(/\b([A-Z][\p{L}]+)(?:\s+|-)ji\b/gu, "$1");
      out = out.replace(/\b([A-Z][a-z]{2,})ji\b/g, (m, stem) => (userWords.has(stem.toLowerCase()) ? stem : m));
    }
  }
  // "shubh naam" is wedding-card Hindi: a friend just says "naam"
  out = out.replace(/\bshubh\s+(naam|name)\b/gi, (m, n) => (m[0] === "S" ? n.charAt(0).toUpperCase() + n.slice(1) : n))
    .replace(/शुभ\s+नाम/g, "नाम");
  return out;
}

// What the user actually typed, newest first: skips system turns and app-written photo
// descriptions ("[User sent a photo ...]"); for voice notes, the quoted words.
function typedUserTexts(messages) {
  return [...messages].reverse().map((m) => {
    const c = (m.content || "").trim();
    if (m.role === "assistant" || /^\[System:/.test(c)) return "";
    const voice = c.match(/^\[User sent a voice note\]:\s*"([\s\S]*)"$/);
    if (voice) return voice[1];
    return /^\[User sent /.test(c) ? "" : c;
  }).filter(Boolean);
}

// Words every mix shares (honorifics, greetings, everyday fillers): never treated as stray.
const SHARED_MIX_WORDS = new Set("bhai bhaiya ji sir madam anna akka garu dada didi namaste haan accha acha achha theek thik sahi ok okay".split(" "));

// Words in a reply that belong to a different language or script than the one the user is writing in,
// e.g. one Tamil-script word in a Tanglish reply, or Tamil "romba" in a Manglish reply.
function findStrayWords(reply, recentUserTexts) {
  const userText = recentUserTexts[0] || "";
  const want = detectScript(userText);
  if (!want || isLanguageNeutral(userText)) return { want, lang: null, stray: [] };
  const body = reply.replace(/\[RM:[^\]]+\]|\[MITRA\]/gi, "");
  const stray = new Set();
  for (const t of body.split(/[\s,.!?।॥:;"'()\[\]]+/).filter(Boolean)) {
    const sc = detectScript(t);
    if (sc && sc !== "Latin" && sc !== want) stray.add(t);
  }
  if (want !== "Latin") return { want, lang: null, stray: [...stray] };
  const lang = romanizedLanguageOf(recentUserTexts);
  if (!lang) return { want, lang, stray: [...stray] };
  const allowed = new Set([...ROMANIZED_SETS[lang], ...SHARED_MIX_WORDS,
    // Hindi words are everyday speech for Punjabi, Marathi and Gujarati speakers, so they aren't stray there
    ...(lang === "Hindi" ? ROMANIZED_SETS.Punjabi : ["Punjabi", "Marathi", "Gujarati"].includes(lang) ? ROMANIZED_SETS.Hindi : [])]);
  const userWords = new Set(recentUserTexts.slice(0, 4).join(" ").toLowerCase().split(/[^a-z]+/));
  for (const t of body.toLowerCase().split(/[^a-z]+/)) {
    if (!t || allowed.has(t) || userWords.has(t)) continue;
    const other = Object.entries(ROMANIZED_SETS).find(([l, set]) => l !== lang && set.has(t));
    if (other) stray.add(`${t} (${other[0]})`);
  }
  return { want, lang, stray: [...stray] };
}

async function enforceReplyScript(text, messages, bodyObj, model, useProxy, key) {
  const recent = typedUserTexts(messages);
  const lastUser = recent[0] || "";
  const want = detectScript(lastUser);
  if (!want || isLanguageNeutral(lastUser)) return text;
  const body = text.replace(/\[RM:[^\]]+\]|\[MITRA\]/gi, "");
  const wrongScript = want !== "Latin" && detectScript(body) !== want;
  const check = findStrayWords(text, recent);
  if (!wrongScript && !check.stray.length) return text;
  const fallback = () => (wrongScript ? transliterateFromDevanagari(text, want) : text);
  const target = want !== "Latin" ? `${want} script` : check.lang ? `${check.lang} written in English letters, mixed with English` : "English, written in English letters";
  const instruction = wrongScript
    ? `[System: Your last reply used the wrong script. Rewrite exactly the same reply in ${want} script only (the same script as the user's message), keeping any [RM: ...] or [MITRA] tags and English loanwords like GST/EMI. Output only the rewritten reply.]`
    : `[System: Your last reply slipped in words from a different language or script: ${check.stray.join(", ")}. The user is writing in ${target}. Rewrite exactly the same reply, replacing only those words with ${check.lang || (want === "Latin" ? "English" : "the user's language")} or English words in ${want === "Latin" ? "English letters" : `${want} script`}. Keep everything else, including any [RM: ...] or [MITRA] tags. Output only the rewritten reply.]`;
  try {
    const retryBody = JSON.parse(JSON.stringify(bodyObj));
    retryBody.contents.push({ role: "model", parts: [{ text }] });
    retryBody.contents.push({ role: "user", parts: [{ text: instruction }] });
    const res = useProxy
      ? await fetchWithTimeout("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model, body: retryBody }) }, 25000)
      : await fetchWithTimeout(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${key}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(retryBody) }, 25000);
    if (!res.ok) return fallback();
    const data = await res.json();
    const rewritten = sanitizeModelReply(data?.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text || "").join("").trim() || "");
    const rewrittenScript = detectScript(rewritten.replace(/\[RM:[^\]]+\]|\[MITRA\]/gi, ""));
    if (rewritten && (want === "Latin" || rewrittenScript === want) &&
        (wrongScript || findStrayWords(rewritten, recent).stray.length < check.stray.length)) return rewritten;
    return fallback();
  } catch {
    return fallback();
  }
}

// Gujarati and Bengali share Devanagari's Unicode layout (offset +0x180 / +0x80), so a reply the
// model wrote in the right language but in Devanagari letters can be converted letter by letter.
function transliterateFromDevanagari(text, want) {
  const target = { Gujarati: { offset: 0x180, re: /\p{Script=Gujarati}/u, fix: { "\u0929": "\u0AA8", "\u0931": "\u0AB0", "\u0934": "\u0AB3", "\u090E": "\u0A8F", "\u0912": "\u0A93" } },
    Bengali: { offset: 0x80, re: /\p{Script=Bengali}/u, fix: { "\u0935": "\u09AC", "\u0929": "\u09A8", "\u0931": "\u09B0", "\u0934": "\u09B2", "\u090E": "\u098F", "\u0912": "\u0993", "\u0936": "\u09B6" } } }[want];
  if (!target || detectScript(text) !== "Devanagari (Hindi/Marathi)") return text;
  return text.replace(/[\u0900-\u0963\u0966-\u097F]/g, (ch) => {
    if (target.fix[ch]) return target.fix[ch];
    const mapped = String.fromCharCode(ch.charCodeAt(0) + target.offset);
    return target.re.test(mapped) ? mapped : ch;
  });
}
