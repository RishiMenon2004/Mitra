/* =====================================================================
   5. MESSAGE RENDERING (All 7 WhatsApp-style types)
   ===================================================================== */
let lastRenderedSender = null;

function renderMessageNode(msg) {
  if (msg.type === "divider") {
    lastRenderedSender = null;
    const div = document.createElement("div");
    div.className = "msg-divider";
    div.textContent = msg.text;
    return div;
  }

  const isUser = msg.from === "user";
  const senderKey = msg.from === "rm" ? `rm:${msg.name || "RM"}` : msg.from;
  const isNewSender = senderKey !== lastRenderedSender;
  lastRenderedSender = senderKey;

  const row = document.createElement("div");
  row.className = `msg-row ${isUser ? "outgoing" : "incoming"}${isNewSender ? " new-sender" : ""}`;

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  // Template label (WhatsApp 24-hour outbound initiator)
  if (msg.type === "template") {
    const tag = document.createElement("div");
    tag.className = "template-tag";
    tag.textContent = "Template";
    bubble.appendChild(tag);
  }

  // RM sender name on first line
  if (msg.from === "rm" && msg.name) {
    const rmName = document.createElement("span");
    rmName.className = "rm-sender-name";
    rmName.textContent = msg.name;
    bubble.appendChild(rmName);
  }

  // Type-specific content
  if (msg.type === "voice") {
    bubble.classList.add("voice-bubble");
    const heights = [6, 12, 18, 10, 21, 15, 8, 19, 14, 22, 11, 16, 9, 18, 13, 20, 10, 14, 8, 12];
    const barsHtml = heights.map((h) => `<span class="voice-bar" style="height:${h}px"></span>`).join("");

    const voiceWrap = document.createElement("div");
    voiceWrap.innerHTML = `
      <div class="voice-row">
        <button class="voice-play-btn" type="button" aria-label="Play voice note">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
        </button>
        <div class="voice-wave-wrap">
          <div class="voice-bars">${barsHtml}</div>
          <div class="voice-sub">
            <span>${escapeHtml(msg.duration || "0:10")}</span>
            <span class="voice-hint">Tap for transcript</span>
          </div>
        </div>
      </div>
      <div class="voice-transcript">
        <span class="voice-transcript-label">English transcript</span>
        ${escapeHtml(msg.transcript || "")}
      </div>
    `;
    bubble.appendChild(voiceWrap);

    // Tap bubble to toggle transcript; play button animates waveform
    let playingVoice = false;
    let voiceInterval = null;
    const playBtn = voiceWrap.querySelector(".voice-play-btn");
    const bars = voiceWrap.querySelectorAll(".voice-bar");
    const hintEl = voiceWrap.querySelector(".voice-hint");

    bubble.addEventListener("click", (e) => {
      bubble.classList.toggle("transcript-open");
      hintEl.textContent = bubble.classList.contains("transcript-open") ? "Hide transcript" : "Tap for transcript";
      scrollToBottom();
    });

    playBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!bubble.classList.contains("transcript-open")) {
        bubble.classList.add("transcript-open");
        hintEl.textContent = "Hide transcript";
      }
      if (playingVoice) {
        clearInterval(voiceInterval);
        playingVoice = false;
        playBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`;
        return;
      }
      playingVoice = true;
      playBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>`;
      let idx = 0;
      bars.forEach((b) => b.classList.remove("played"));
      voiceInterval = setInterval(() => {
        if (idx < bars.length) {
          bars[idx].classList.add("played");
          idx++;
        } else {
          clearInterval(voiceInterval);
          playingVoice = false;
          playBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`;
        }
      }, 140);
    });
  } else if (msg.type === "photo") {
    const photoDiv = document.createElement("div");
    if (msg.imageUrl) {
      photoDiv.innerHTML = `
        <div class="photo-card">
          <img src="${msg.imageUrl}" alt="Uploaded photo" style="width:100%;max-height:200px;object-fit:cover;display:block;" />
        </div>
        ${msg.caption ? `<div class="photo-caption">${escapeHtml(msg.caption)}</div>` : ""}
      `;
    } else {
      photoDiv.innerHTML = `
        <div class="photo-card">
          <div class="photo-preview">
            <div class="photo-doc-sheet">
              <div class="photo-doc-line head"></div>
              <div class="photo-doc-line"></div>
              <div class="photo-doc-line"></div>
              <div class="photo-doc-line short"></div>
              <div class="photo-doc-line"></div>
              <div class="photo-doc-line short"></div>
            </div>
            <span class="photo-badge">📷 Photo attached</span>
          </div>
        </div>
        ${msg.caption ? `<div class="photo-caption">${escapeHtml(msg.caption)}</div>` : ""}
      `;
    }
    bubble.appendChild(photoDiv);
  } else {
    // Standard text / template / RM text
    if (msg.text) {
      const textEl = document.createElement("div");
      textEl.className = "bubble-text";
      textEl.innerHTML = formatChatTextHtml(msg.text);
      bubble.appendChild(textEl);
    }
  }

  // WhatsApp-native grey footer line when public sources were verified
  if (Array.isArray(msg.sources) && msg.sources.length > 0) {
    const footerNote = document.createElement("div");
    footerNote.className = "wa-footer-note";
    footerNote.textContent = `✓ Verified from ${msg.sources.length} public ${msg.sources.length === 1 ? "source" : "sources"}`;
    bubble.appendChild(footerNote);
  }

  if (Array.isArray(msg.languageWords) && msg.languageWords.length > 0) {
    const words = document.createElement("div");
    words.className = "lang-words";
    words.innerHTML = msg.languageWords.map(([code, w]) => `<span lang="${code}">${escapeHtml(w)}</span>`).join(" ");
    bubble.appendChild(words);
  }

  // Timestamp & blue ticks
  const meta = document.createElement("div");
  meta.className = "bubble-meta";
  const timeStr = msg.time || currentTimeStr();
  meta.innerHTML = `<span>${escapeHtml(timeStr)}</span>` + (isUser
    ? `<svg class="ticks-svg" viewBox="0 0 18 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 6l3 3L11 2"/><path d="M6.5 6l3 3L16 2"/></svg>`
    : "");
  bubble.appendChild(meta);
  row.appendChild(bubble);

  // Standalone forwardable bubble for drafted messages (WhatsApp-native pattern)
  if (msg.draft) {
    const fwdWrap = document.createElement("div");
    fwdWrap.className = "forward-bubble-wrap";

    const draftBubble = document.createElement("div");
    draftBubble.className = "bubble";
    draftBubble.style.borderTopLeftRadius = "10px";
    draftBubble.innerHTML = `
      <div class="bubble-text">${formatChatTextHtml(msg.draft)}</div>
      <div class="bubble-meta"><span>${escapeHtml(timeStr)}</span></div>
    `;

    const fwdBtn = document.createElement("button");
    fwdBtn.type = "button";
    fwdBtn.className = "wa-forward-btn";
    fwdBtn.title = "Forward / copy draft";
    fwdBtn.setAttribute("aria-label", "Forward draft message");
    const waForwardSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M14 8V4l7 7-7 7v-4.1c-5 0-8.5 1.6-11 5.1 1-5 4-10 11-11z"/><path d="M18 4l7 7-7 7v-2.8L22.2 11 18 6.8V4z" opacity="0.9"/></svg>`;
    fwdBtn.innerHTML = waForwardSvg;
    fwdBtn.addEventListener("click", () => {
      navigator.clipboard?.writeText(msg.draft).catch(() => {});
      fwdBtn.classList.add("copied");
      fwdBtn.title = "Copied to forward ✓";
      fwdBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
      setTimeout(() => {
        fwdBtn.classList.remove("copied");
        fwdBtn.title = "Forward / copy draft";
        fwdBtn.innerHTML = waForwardSvg;
      }, 1500);
    });

    fwdWrap.appendChild(draftBubble);
    fwdWrap.appendChild(fwdBtn);
    row.appendChild(fwdWrap);
  }

  // WhatsApp-native Interactive List Button ("Choose language") for fresh onboarding
  if (Array.isArray(msg.languageList) && msg.languageList.length > 0) {
    const langBtn = document.createElement("button");
    langBtn.type = "button";
    langBtn.className = "wa-list-btn";
    langBtn.innerHTML = `
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="14" y2="18"/></svg>
      <span>Choose language</span>
    `;
    langBtn.addEventListener("click", () => openLanguageSheet(msg.languageList, langBtn));
    bubble.appendChild(langBtn);
  }

  // WhatsApp-native Interactive List Button ("View sources") attached inside the bubble
  if (msg.cta === "link-bank" || msg.cta === "view-bank") {
    const ctaBtn = document.createElement("button");
    ctaBtn.type = "button";
    ctaBtn.className = "wa-list-btn";
    ctaBtn.innerHTML = msg.cta === "link-bank"
      ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg><span>${escapeHtml(flowText().cta_link)}</span>`
      : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="14" y2="18"/></svg><span>${escapeHtml(flowText().cta_view)}</span>`;
    ctaBtn.addEventListener("click", () => (msg.cta === "link-bank" ? openBankFlow() : openLinkedAccountSheet()));
    bubble.appendChild(ctaBtn);
  }

  if (Array.isArray(msg.sources) && msg.sources.length > 0) {
    const listBtn = document.createElement("button");
    listBtn.type = "button";
    listBtn.className = "wa-list-btn";
    listBtn.innerHTML = `
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="14" y2="18"/></svg>
      <span>View sources</span>
    `;
    listBtn.addEventListener("click", () => openSourcesSheet(msg.sources));
    bubble.appendChild(listBtn);
  }

  // Quick-reply buttons (max 3 per WhatsApp rules) attached inside the bubble
  if (Array.isArray(msg.buttons) && msg.buttons.length > 0) {
    const qrWrap = document.createElement("div");
    qrWrap.className = "quick-replies";
    msg.buttons.slice(0, 3).forEach((label) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quick-reply-btn";
      btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg><span>${escapeHtml(label)}</span>`;
      btn.addEventListener("click", () => {
        qrWrap.querySelectorAll("button").forEach((b) => (b.disabled = true));
        if (state.mode === "live") {
          handleLiveUserSend(label);
        } else {
          stepNextScriptMessage();
        }
      });
      qrWrap.appendChild(btn);
    });
    bubble.appendChild(qrWrap);
  }

  if (msg.time && /^\d{1,2}:\d{2}$/.test(msg.time)) {
    els.statusClock.textContent = msg.time;
  }

  return row;
}

function openSourcesSheet(sources) {
  els.sourcesSheetBackdrop.querySelector(".sheet-title").textContent = "Verified public sources";
  els.sourcesSheetBackdrop.querySelector(".sheet-sub").textContent = "Mitra 3-step credibility check";
  els.sourcesSheetList.innerHTML = sources
    .map((s) => `
      <a class="sheet-source-row" href="${escapeHtml(s.uri)}" target="_blank" rel="noopener">
        <div class="sheet-source-top">
          <span class="sheet-tier">${escapeHtml(s.tier || "Public Source")}</span>
          <span class="sheet-domain">${escapeHtml(s.domain || "")} ↗</span>
        </div>
        <div class="sheet-source-title">${escapeHtml(s.title || s.uri)}</div>
      </a>
    `)
    .join("");
  els.sourcesSheetBackdrop.classList.add("open");
}

function openLanguageSheet(languages, triggerBtn) {
  els.sourcesSheetBackdrop.querySelector(".sheet-title").textContent = "Choose your language";
  els.sourcesSheetBackdrop.querySelector(".sheet-sub").textContent = "Or just type in any Indian language";
  els.sourcesSheetList.innerHTML = "";
  languages.forEach((lang) => {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "sheet-source-row";
    row.style.width = "100%";
    row.style.textAlign = "left";
    row.style.cursor = "pointer";
    row.style.fontFamily = "var(--font-phone)";
    row.innerHTML = `
      <div class="sheet-source-top">
        <span class="sheet-source-title">${escapeHtml(lang.native)}</span>
        <span class="sheet-domain">${escapeHtml(lang.en)}</span>
      </div>
    `;
    row.addEventListener("click", () => {
      closeSourcesSheet();
      if (triggerBtn) triggerBtn.disabled = true;
      handleLiveUserSend(lang.sendText, {
        displayMsg: { from: "user", type: "text", text: lang.label, time: currentTimeStr() }
      });
    });
    els.sourcesSheetList.appendChild(row);
  });
  els.sourcesSheetBackdrop.classList.add("open");
}

function closeSourcesSheet() {
  els.sourcesSheetBackdrop.classList.remove("open");
}

els.closeSourcesSheetBtn.addEventListener("click", closeSourcesSheet);
els.sourcesSheetBackdrop.addEventListener("click", (e) => {
  if (e.target === els.sourcesSheetBackdrop) closeSourcesSheet();
});

function appendMessage(msg) {
  const node = renderMessageNode(msg);
  els.messagesContainer.appendChild(node);
  scrollToBottom();
}
