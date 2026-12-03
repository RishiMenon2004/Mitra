/* =====================================================================
   7. LIVE AI MODE ENGINE (Mitra initiates, AI replies in multi-bubbles)
   ===================================================================== */
function buildFullSystemPrompt() {
  const fallbackCtx = state.mode === "live" ? buildFreshOnboardingContext(state.freshRM || (state.freshRM = pickRandomRM()), state.linked) : getCurrentScenario().context;
  const ctx = els.contextEditor.value.trim() || fallbackCtx;
  return MITRA_SYSTEM_PROMPT.replace("{{USER_CONTEXT}}", ctx);
}

async function checkServerConfig() {
  if (location.protocol === "file:") return false;
  try {
    const res = await fetch("/api/config");
    if (!res.ok) return false;
    const cfg = await res.json();
    state.hasServerKey = Boolean(cfg.hasServerKey);
    if (state.hasServerKey) {
      if (els.apiKeyRow) els.apiKeyRow.style.display = "none";
    } else {
      if (els.apiKeyRow) els.apiKeyRow.style.display = "flex";
      els.apiKeyInput.placeholder = "Paste Google AI Studio API key (AIza...)";
      if (!state.apiKey.trim()) els.devSettings.open = true;
    }
    updateApiStatusUI();
    return state.hasServerKey;
  } catch {
    return false;
  }
}

function hasActiveKey() {
  return Boolean(state.apiKey.trim() || state.hasServerKey);
}

function updateApiStatusUI(customMsg = null, ok = null) {
  const ready = hasActiveKey();
  const isReady = ok !== null ? ok : ready;
  els.apiStatusDot.classList.toggle("ready", isReady);
  if (customMsg) {
    els.apiStatusText.textContent = customMsg;
  } else if (state.apiKey.trim()) {
    els.apiStatusText.textContent = `Ready · ${state.model}`;
  } else if (state.hasServerKey) {
    els.apiStatusText.textContent = `Ready (.env) · ${state.model}`;
  } else {
    els.apiStatusText.textContent = "Enter Google AI Studio key";
  }
}

function initLiveConversation({ generateOpenerWithAI = false } = {}) {
  clearTimers();
  state.liveBusy = false;
  state.activeRM = null;
  state.linked = null;
  bankFlow.step = "closed";
  els.bankFlow.classList.remove("open");
  state.liveHistory = [];
  els.headerSubtitle.textContent = "online";
  els.messagesContainer.innerHTML = "";
  lastRenderedSender = null;
  state.freshRM = pickRandomRM();
  els.contextEditor.value = buildFreshOnboardingContext(state.freshRM);

  if (generateOpenerWithAI) {
    triggerAiProactiveOpener();
  } else {
    // Fresh onboarding: Mitra initiates with a warm WhatsApp template asking their preferred language
    const opener1 = {
      from: "mitra",
      type: "template",
      text: "Namaste! I'm Mitra, your business companion from FlexiLoans.",
      time: currentTimeStr()
    };
    const opener2 = {
      from: "mitra",
      type: "text",
      text: "Which language are you most comfortable chatting in? Pick from the list below, or just type in your language.",
      // "Language" in every language on the list: a WhatsApp footer (plain text, max 60 characters; this is 47)
      languageWords: [["en", "Language"], ["hi", "भाषा"], ["ta", "மொழி"], ["te", "భాష"], ["gu", "ભાષા"], ["pa", "ਭਾਸ਼ਾ"], ["kn", "ಭಾಷೆ"], ["ml", "ഭാഷ"], ["bn", "ভাষা"]],
      languageList: [
        { native: "English", en: "English", label: "English", sendText: "English" },
        { native: "हिन्दी", en: "Hindi", label: "हिन्दी", sendText: "हिन्दी में बात करें" },
        { native: "Hinglish", en: "Hindi + English", label: "Hinglish", sendText: "Hinglish mein baat karte hain" },
        { native: "தமிழ்", en: "Tamil", label: "தமிழ்", sendText: "தமிழில் பேசலாம்" },
        { native: "తెలుగు", en: "Telugu", label: "తెలుగు", sendText: "తెలుగులో మాట్లాడుకుందాం" },
        { native: "मराठी", en: "Marathi", label: "मराठी", sendText: "मराठीत बोलूया" },
        { native: "ગુજરાતી", en: "Gujarati", label: "ગુજરાતી", sendText: "ગુજરાતીમાં વાત કરીએ" },
        { native: "ਪੰਜਾਬੀ", en: "Punjabi", label: "ਪੰਜਾਬੀ", sendText: "ਪੰਜਾਬੀ ਵਿੱਚ ਗੱਲ ਕਰੀਏ" },
        { native: "ಕನ್ನಡ", en: "Kannada", label: "ಕನ್ನಡ", sendText: "ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡೋಣ" },
        { native: "മലയാളം", en: "Malayalam", label: "മലയാളം", sendText: "മലയാളത്തിൽ സംസാരിക്കാം" },
        { native: "বাংলা", en: "Bengali", label: "বাংলা", sendText: "বাংলায় কথা বলি" }
      ],
      time: currentTimeStr()
    };
    setTyping(true, "typing…");
    state.typingTimer = setTimeout(() => {
      setTyping(false);
      appendMessage(opener1);
      setTyping(true, "typing…");
      state.typingTimer = setTimeout(() => {
        setTyping(false);
        appendMessage(opener2);
        state.liveHistory.push({ role: "assistant", content: `${opener1.text}\n\n${opener2.text}` });
      }, 700);
    }, 500);
  }
}

async function triggerAiProactiveOpener() {
  if (state.liveBusy) return;
  if (!hasActiveKey()) await checkServerConfig();
  if (!hasActiveKey()) {
    appendMessage({
      from: "mitra",
      type: "text",
      text: "Paste your Google AI Studio API key in .env (or in the panel on the right) to generate a live AI opener.",
      time: currentTimeStr()
    });
    return;
  }

  state.liveBusy = true;
  setTyping(true, state.activeRM ? `${state.activeRM.split(",")[0]} is typing…` : "typing…");
  try {
    const promptForOpener =
      "Start a new WhatsApp conversation with this user as Mitra. Because it is outside the 24-hour window, send ONLY ONE short approved template message (1–2 sentences max): a warm regional greeting, clearly state that you spotted something specific they should look at (based on their User context), and end with an easy question inviting them to reply (like 'Want to take a quick look?'). Do not dump all the numbers yet—wait for them to reply.";
    const { text: replyText } = await callLLM([{ role: "user", content: promptForOpener }], { enableSearch: false });
    setTyping(false);
    const clean = replyText.trim().split(/\n\s*\n/)[0];
    appendMessage({ from: "mitra", type: "template", text: clean, time: currentTimeStr() });
    state.liveHistory.push({ role: "assistant", content: clean });
  } catch (err) {
    setTyping(false);
    appendMessage({
      from: "mitra",
      type: "text",
      text: `Could not reach AI model: ${err.message}`,
      time: currentTimeStr()
    });
  } finally {
    state.liveBusy = false;
  }
}

// Mitra announced it is bringing in / connecting the RM (in any language) without the tag.
// A question ("Should I bring in our RM?") is an offer, not a handoff.
function looksLikeRmHandoff(bubbles) {
  return bubbles.some((b) => b.from === "mitra" && !/\?\s*$/.test(b.text || "") &&
    /relationship manager|\bRM\b|रिलेशनशिप|ரிலேஷன்ஷிப்|రిలేషన్‌షిప్|ರಿಲೇಶನ್‌ಶಿಪ್|রিলেশনশিপ|રિલેશનશિપ|ਰਿਲੇਸ਼ਨਸ਼ਿਪ|റിലേഷൻഷിപ്പ്/i.test(b.text || "") &&
    /bring|bringing|connect|loop(ing)? in|join|bula|bulata|bulaa|bhej|jod|milwa|niye ash|jure dich|teeskoch|connect chest|kootti|varuthuren|karetho|ಕರೆ|அழைக்|పిలు|ডাক|બોલાવ|ਬੁਲਾ|बुला|जोड़|കൊണ്ടുവര|જોડ|যোগ|ਜੋੜ|இணை|కలుపు|ಸಂಪರ್ಕ|ബന്ധിപ്പ|कनेक्ट|કનેક્ટ|কানেক্ট|ਕਨੈਕਟ|கனெக்ட்|కనెక్ట్|ಕನೆಕ್ಟ್|കണക്ട്/i.test(b.text || ""));
}

function parseBubbleParts(rawText) {
  // Split on blank lines into separate WhatsApp bubbles (one idea per message)
  // Clean up lightweight-model formatting slips (em-dashes, stray **bold**, bullet prefixes)
  const paragraphs = rawText
    .replace(/\r\n/g, "\n")
    .replace(/\s+—\s+/g, ", ")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^[\-*•]\s+/gm, "")
    .replace(/\s*(\[RM:[^\]]+\]|\[MITRA\])/gi, "\n\n$1")
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  // [LINK_BANK]: Mitra offers to link the bank; show the Link button on that bubble.
  const ctaAt = new Set();
  const cleaned = [];
  for (const raw of paragraphs) {
    const p = raw.replace(/\s*\[LINK_BANK\]\s*/gi, " ").trim();
    if (/\[LINK_BANK\]/i.test(raw)) ctaAt.add(p ? cleaned.length : cleaned.length - 1);
    if (p) cleaned.push(p);
  }

  const parts = cleaned.map((p) => {
    // Explicit handback from RM to Mitra: [MITRA] ...
    const mitraMatch = p.match(/^\[MITRA\]\s*([\s\S]*)$/i);
    if (mitraMatch) {
      state.activeRM = null;
      p = mitraMatch[1].trim();
      if (!p) return null;
    }

    // Detect RM handoff prefix: [RM: Priya, FlexiLoans RM] ...
    const rmMatch = p.match(/^\[RM:\s*([^\]]+)\]\s*([\s\S]*)$/i);
    if (rmMatch) {
      state.activeRM = rmMatch[1].trim();
      const rmText = rmMatch[2].trim();
      // A bare tag on its own line: the RM's words (if any) follow in the next paragraph
      if (!rmText) return null;
      return { from: "rm", name: state.activeRM, type: "text", text: rmText };
    }

    // If an RM is currently active in the chat, keep rendering as that RM until [MITRA] hands back
    if (state.activeRM) {
      return { from: "rm", name: state.activeRM, type: "text", text: p };
    }

    // Detect drafted message wrapped in quotes after "Here you go:" or similar
    const draftMatch = p.match(/^([\s\S]{0,120}?:\s*)[“"]([\s\S]{25,})[”"]\.?$/);
    if (draftMatch) {
      return {
        from: "mitra",
        type: "text",
        text: draftMatch[1].trim(),
        draft: draftMatch[2].trim()
      };
    }

    return { from: "mitra", type: "text", text: p };
  }).map((b, i) => (b && ctaAt.has(i) && !state.linked ? { ...b, cta: "link-bank" } : b)).filter(Boolean);
  return mergeIntoOneMessage(parts);
}

// WhatsApp charges per business message, so whatever one sender says in a turn goes out as
// ONE message (paragraphs kept as line breaks). A drafted reminder stays its own forwardable
// message, with any text before it as its intro.
function mergeIntoOneMessage(parts) {
  const out = [];
  for (const b of parts) {
    const prev = out[out.length - 1];
    if (prev && prev.from === b.from && prev.name === b.name && !prev.draft && b.type === "text" && prev.type === "text") {
      out[out.length - 1] = { ...b, text: [prev.text, b.text].filter(Boolean).join("\n\n"), cta: b.cta || prev.cta };
    } else out.push(b);
  }
  return out;
}

async function handleLiveUserSend(text, { displayMsg = null, image = null, silent = false, enableSearch = true, cta = null } = {}) {
  if (state.liveBusy) return;
  const trimmed = (text || "").trim();
  if (!trimmed && !image) return;

  // Render user bubble (system turns, like "user just linked their bank", stay hidden)
  if (!silent) appendMessage(
    displayMsg || {
      from: "user",
      type: "text",
      text: trimmed,
      time: currentTimeStr()
    }
  );

  state.liveHistory.push({ role: "user", content: trimmed || "Please look at this photo and explain it.", image });

  if (!hasActiveKey()) await checkServerConfig();
  if (!hasActiveKey()) {
    appendMessage({
      from: "mitra",
      type: "text",
      text: "Paste your Google AI Studio API key in .env (or in the panel on the right), or switch to Scripted Demo mode.",
      time: currentTimeStr()
    });
    return;
  }

  state.liveBusy = true;
  setTyping(true, state.activeRM ? `${state.activeRM.split(",")[0]} is typing…` : "typing…");

  try {
    const rmBefore = state.activeRM;
    const { text: replyText, sources } = await callLLM(state.liveHistory, { enableSearch });
    state.liveHistory.push({ role: "assistant", content: replyText });

    const bubbles = parseBubbleParts(replyText);

    // Mitra handed over to the RM but the model stopped before the RM said anything:
    // ask once more so the RM actually introduces themselves.
    if (!state.activeRM && state.freshRM && looksLikeRmHandoff(bubbles)) {
      state.activeRM = `${state.freshRM.name}, FlexiLoans RM`;
    }
    if (state.activeRM && state.activeRM !== rmBefore && !bubbles.some((b) => b.from === "rm")) {
      const rmFirstName = state.activeRM.split(",")[0];
      try {
        const followUp = await callLLM(
          [...state.liveHistory, {
            role: "user",
            content: `[System: ${state.activeRM} has just joined the chat. Write ${rmFirstName}'s first message now${state.freshRM && state.freshRM.name === rmFirstName ? ` (${rmFirstName} is ${state.freshRM.gender === "f" ? "female: use feminine first-person verb forms" : "male: use masculine first-person verb forms"} in gendered languages)` : ""}: a short warm self-introduction and one question about what they need, in the same language as the user's last message. Do not repeat Mitra's handoff line.]`
          }],
          { enableSearch: false }
        );
        const rmText = followUp.text.replace(/^\[RM:\s*[^\]]+\]\s*/i, "").trim();
        if (rmText) {
          state.liveHistory.push({ role: "assistant", content: `[RM: ${state.activeRM}] ${rmText}` });
          for (const p of parseBubbleParts(rmText)) bubbles.push(p.from === "mitra" ? { ...p, from: "rm", name: state.activeRM } : p);
        }
      } catch (e) {
        console.warn("RM follow-up failed", e);
      }
    }
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      if (i > 0) {
        setTyping(true, b.from === "rm" ? `${b.name.split(",")[0]} is typing…` : "typing…");
        await new Promise((r) => setTimeout(r, getTypingDurationMs(b.text || b.draft || "")));
      }
      setTyping(false);
      const isLast = i === bubbles.length - 1;
      appendMessage({ ...b, cta: isLast && cta ? cta : b.cta, sources: isLast && sources.length ? sources : undefined, time: currentTimeStr() });
    }
  } catch (err) {
    setTyping(false);
    appendMessage({
      from: "mitra",
      type: "text",
      text: `Couldn't get a reply (${err.message}). Check your Google AI Studio key or try switching model in the panel.`,
      time: currentTimeStr()
    });
  } finally {
    state.liveBusy = false;
  }
}

function needsPublicDataSearch(text) {
  return /\b(price|prices|rate|rates|bhav|daam|kimat|cost|paishe|paise|kharch|freight|transport|tempo|truck|bhaada|diesel|petrol|fuel|mandi|wholesale|scheme|yojana|subsidy|pmfme|mudra|udyam|deadline|due date|gst|hing|hiing|asafoetida|cotton|yarn|fabric|masala|spice)\b/i.test(text || "");
}

async function fetchVerifiedPublicData(userText) {
  if (location.protocol === "file:" || !needsPublicDataSearch(userText)) return [];
  try {
    const res = await fetchWithTimeout("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: userText.slice(0, 160) })
    }, 4000);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.results) ? data.results : [];
  } catch {
    return [];
  }
}

// Bigger Gemini models "think" before answering by default. On Mitra's long prompt that thinking
// can eat the whole 550-token reply budget (empty or cut-off reply) or run past the 25s timeout.
// A WhatsApp reply needs no deep reasoning, so keep it to the minimum each model allows.
function thinkingConfigFor(model) {
  const m = model.toLowerCase();
  if (/lite|gemma|tts|image|banana/.test(m)) return null;      // already no thinking, or not supported
  if (/^gemini-2\.5-flash/.test(m)) return { thinkingBudget: 0 };
  if (/^gemini-2\.5-pro/.test(m)) return { thinkingBudget: 128 }; // 2.5 Pro can't switch it off
  if (/pro/.test(m)) return { thinkingLevel: "low" };             // Pro models don't offer "minimal"
  return { thinkingLevel: "minimal" };
}

// step 0: the model's lowest level; 1: "low" (some models, e.g. 3.8 Flash, reject "minimal"); 2: leave it out
function withThinking(bodyObj, model, step = 0) {
  let cfg = step < 2 && thinkingConfigFor(model);
  if (cfg && step === 1) cfg = cfg.thinkingLevel ? { thinkingLevel: "low" } : null;
  if (!cfg) return bodyObj;
  // even "low" thinking uses some tokens, so give the reply room on top of it
  return { ...bodyObj, generationConfig: { ...bodyObj.generationConfig, maxOutputTokens: 1200, thinkingConfig: cfg } };
}

async function callLLM(messages, { enableSearch = true } = {}) {
  let systemPrompt = buildFullSystemPrompt();
  const primaryModel = state.model.trim() || "gemini-3.5-flash";
  const fallbackOrder = [primaryModel, "gemini-3.5-flash-lite"]
    .filter((m, idx, arr) => arr.indexOf(m) === idx);
  const key = encodeURIComponent(state.apiKey.trim());

  // Step 1-3 Public Data Verification: fetch live credible Indian sources via local server
  const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
  const verifiedSources = enableSearch && lastUserMsg ? await fetchVerifiedPublicData(lastUserMsg.content) : [];
  if (verifiedSources.length > 0) {
    const block = verifiedSources
      .map((s, idx) => `${idx + 1}. [${s.tier} · ${s.domain}] ${s.title}\n   Snippet: ${s.snippet}`)
      .join("\n");
    systemPrompt += `\n\n## Live Verified Public Data (retrieved right now — apply Mitra's 3-step verification)\n${block}\nUse these verified snippets to give realistic rounded ranges in plain words, mention where they come from (e.g. trade/mandi listings), and ask for any business-specific details you still need.`;
  }

  // Gemini requires contents to start with 'user' and alternate roles.
  // Because Mitra initiates WhatsApp conversations, prepend a session cue if the first turn is 'model'.
  const contents = [];
  for (const m of messages) {
    const role = m.role === "assistant" ? "model" : "user";
    if (contents.length === 0 && role === "model") {
      contents.push({
        role: "user",
        parts: [{ text: "[WhatsApp 24-hour window trigger: Mitra sent the following outbound template message to start the chat.]" }]
      });
    }
    const parts = [];
    if (m.content) parts.push({ text: m.content });
    if (m.image && m.image.data) {
      parts.push({ inlineData: { mimeType: m.image.mimeType, data: m.image.data } });
    }
    const prev = contents[contents.length - 1];
    if (prev && prev.role === role) {
      prev.parts.push(...parts);
    } else {
      contents.push({ role, parts });
    }
  }

  // Attach a per-turn language directive to the final user message so Flash-Lite
  // breaks previous-turn language inertia and switches immediately.
  const lastTurn = contents[contents.length - 1];
  if (lastTurn && lastTurn.role === "user") {
    if (state.activeRM) {
      lastTurn.parts.push({
        text: `\n[RM Handoff Active: You are currently speaking as the human relationship manager (${state.activeRM}), NOT Mitra. Stay in character as ${state.activeRM} for this reply and do NOT switch back to Mitra until the RM topic is finished or the user asks for Mitra. When ${state.activeRM} explicitly signs off and hands the chat back to Mitra, start Mitra's paragraph with [MITRA].]`
      });
    }
    if (messages.length > 1) {
      lastTurn.parts.push({
        text: `\n[Reminder: Do NOT start with a greeting (Namaste/Namaskar/Vanakkam/Sat Sri Akal). Keep it to ONE short plain-text message, no bold or lists, and only quote numbers present in User Context or Verified Public Data.]`
      });
    }
    const typedTexts = typedUserTexts(messages);
    lastTurn.parts.push({ text: buildLanguageCue(typedTexts[0] || "", typedTexts.slice(1)) });
  }

  const bodyObj = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents,
    generationConfig: {
      temperature: 0.55,
      maxOutputTokens: 550
    }
  };

  const useProxy = !state.apiKey.trim() && state.hasServerKey;
  let lastErr = null;
  let thinkingStep = 0;
  for (let i = 0; i < fallbackOrder.length; i++) {
    const candidate = fallbackOrder[i];
    const body = withThinking(bodyObj, candidate, thinkingStep);
    const waitMs = i < fallbackOrder.length - 1 ? 10000 : 25000;
    const t0 = performance.now();
    const res = useProxy
      ? await fetchWithTimeout("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model: candidate, body })
        }, waitMs).catch((e) => ({ ok: false, status: 408, json: async () => ({ error: { message: `timed out after ${waitMs / 1000}s` } }) }))
      : await fetchWithTimeout(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(candidate)}:generateContent?key=${key}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
          },
          waitMs
        ).catch((e) => ({ ok: false, status: 408, json: async () => ({ error: { message: `timed out after ${waitMs / 1000}s` } }) }));

    const data = await res.json();
    console.info(`[Mitra] ${candidate}: ${res.status} in ${((performance.now() - t0) / 1000).toFixed(1)}s`);
    if (res.ok) {
      const text = sanitizeModelReply(data?.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text || "").join("").trim() || "");
      if (text) {
        const fixed = polishReply(await enforceReplyScript(text, messages, body, candidate, useProxy, key), messages);
        return { text: fixed, sources: verifiedSources };
      }
      lastErr = new Error("Empty response from Gemini");
      continue;
    }

    const msg = data?.error?.message || `HTTP ${res.status}`;
    lastErr = new Error(msg);
    // This model doesn't accept that thinking level: same model again, one step up
    if (res.status === 400 && body !== bodyObj && /thinking/i.test(msg)) {
      thinkingStep++;
      i--;
      continue;
    }
    thinkingStep = 0;
    const retryable = res.status === 408 || res.status === 503 || res.status === 429 || res.status === 404 || /high demand|overloaded|no longer available/i.test(msg);
    if (!retryable) throw lastErr;
  }
  throw lastErr || new Error("Gemini request failed");
}

// Safety net: strip any planning/meta text the model leaks into its reply
// (e.g. "The user wrote ... As per the rules ..." followed by "Draft reply: ...").
function sanitizeModelReply(raw) {
  let text = (raw || "").trim();
  if (!text) return text;
  const draftMatch = text.match(/(?:^|\n)\s*\**\s*(?:draft|final)\s*(?:reply|response|message)\s*\**\s*:\s*/i);
  if (draftMatch) text = text.slice(draftMatch.index + draftMatch[0].length).trim();
  const metaRe = /^(?:the user(?:'s)?\b|user (?:wrote|said|replied|is)\b|as per (?:the )?rules\b|according to (?:the )?(?:rules|instructions)\b|i (?:must|should|will|need to) (?:reply|respond|politely)\b|(?:thinking|reasoning|analysis|note)\s*:)/i;
  const paras = text.split(/\n\s*\n/).filter((p) => !metaRe.test(p.trim()));
  text = paras.join("\n\n").trim();
  // Undo a leaked quoted draft immediately repeated unquoted: "X"X -> X
  const dup = text.match(/^["\u201c]([\s\S]+?)["\u201d]\s*([\s\S]+)$/);
  if (dup && dup[2].trim() === dup[1].trim()) text = dup[1].trim();
  text = text.replace(/^["\u201c]([\s\S]+)["\u201d]$/, "$1").trim();
  return text || (raw || "").trim();
}
