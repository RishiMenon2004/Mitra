/* =====================================================================
   8. SCENARIO & MODE SWITCHING
   ===================================================================== */
function langPair(lang) {
  const map = {
    "Tanglish ↔ EN": { native: "தமிழ்", en: "Tamil" },
    "Punjabi · ਗੁਰਮੁਖੀ": { native: "ਪੰਜਾਬੀ", en: "Punjabi" },
    "Telugu · తెలుగు": { native: "తెలుగు", en: "Telugu" },
    "Hindi · हिन्दी": { native: "हिन्दी", en: "Hindi" },
    "Kanglish ↔ EN": { native: "ಕನ್ನಡ", en: "Kannada" },
    "Marathi · मराठी": { native: "मराठी", en: "Marathi" },
    "Gujarati · ગુજરાતી": { native: "ગુજરાતી", en: "Gujarati" },
    "Benglish ↔ বাংলা": { native: "বাংলা", en: "Bengali" }
  };
  return map[lang] || { native: lang, en: "" };
}

function renderScenarioCards() {
  els.scenarioGrid.innerHTML = "";
  SCENARIOS.forEach((sc, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `scenario-card${idx === state.scenarioIndex ? " active" : ""}`;
    const lp = langPair(sc.language);
    btn.innerHTML = `
      <div class="sc-row">
        <div class="sc-left">
          <span class="sc-biz">${escapeHtml(sc.business)}</span>
          <span class="sc-town">${escapeHtml(sc.place)}</span>
        </div>
        <div class="sc-lang-col">
          <span class="sc-lang-native">${escapeHtml(lp.native)}</span>
          ${lp.en ? `<span class="sc-lang-en">${escapeHtml(lp.en)}</span>` : ""}
        </div>
      </div>
      <div class="sc-summary">${escapeHtml(sc.user)} · ${escapeHtml(sc.flow)}</div>
    `;
    btn.addEventListener("click", () => selectScenario(idx));
    els.scenarioGrid.appendChild(btn);
  });
}

function selectScenario(idx) {
  state.scenarioIndex = idx;
  const sc = getCurrentScenario();

  // Update panel info
  renderScenarioCards();
  els.contextEditor.value = sc.context;

  // Update language pill inside phone
  updateLangPill();

  if (state.mode === "live") {
    initLiveConversation();
  } else {
    // In scripted mode, show the opening template message immediately (WhatsApp starts!)
    renderScriptUpTo(1);
  }
  if (isMobileView()) closeMobileDrawer();
}

function updateLangPill() {
  if (state.mode === "live") {
    els.langPill.classList.remove("is-live");
    els.langPillText.textContent = "New chat · Mitra onboarding";
  } else {
    const sc = getCurrentScenario();
    const town = sc.place.split(",")[0];
    els.langPill.classList.remove("is-live");
    els.langPillText.textContent = `${sc.user} · ${sc.business}, ${town}`;
  }
}

// Switching Live Chat / Guided Demo: the panel grows or shrinks smoothly instead of snapping,
// and the newly shown cards slide up into place.
let panelAnim = null;
function animatePanelSwitch(fromHeight, shown) {
  const panel = els.presenterPanel;
  if (!fromHeight || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const toHeight = panel.getBoundingClientRect().height;
  const easing = "cubic-bezier(0.22, 1, 0.36, 1)";
  if (panelAnim) panelAnim.cancel();
  if (Math.abs(toHeight - fromHeight) > 1) {
    panel.style.overflow = "hidden";
    panelAnim = panel.animate([{ height: `${fromHeight}px` }, { height: `${toHeight}px` }], { duration: 380, easing });
    panelAnim.onfinish = panelAnim.oncancel = () => { panel.style.overflow = ""; panelAnim = null; };
  }
  shown.filter(Boolean).forEach((el, i) => el.animate(
    [{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "translateY(0)" }],
    { duration: 380, delay: 40 + i * 60, easing, fill: "backwards" }
  ));
}

function setMode(mode) {
  bankFlow.step = "closed";
  els.bankFlow.classList.remove("open");
  state.mode = mode;
  clearTimers();
  els.attachMenu.classList.remove("open");

  const isLive = mode === "live";
  const panelHeightBefore = els.presenterPanel.getBoundingClientRect().height;
  els.appShell.classList.toggle("is-script-mode", !isLive);
  els.modeLiveBtn.classList.toggle("active", isLive);
  els.modeScriptBtn.classList.toggle("active", !isLive);
  els.presenterPanel.classList.toggle("mode-script", !isLive);
  els.liveCard.style.display = isLive ? "flex" : "none";
  els.scriptControlsCard.style.display = isLive ? "none" : "flex";
  if (els.scenarioSection) els.scenarioSection.style.display = isLive ? "none" : "block";
  animatePanelSwitch(panelHeightBefore, isLive ? [els.liveCard] : [els.scriptControlsCard, els.scenarioSection]);

  els.chatInput.disabled = !isLive;
  els.chatInput.placeholder = isLive ? "Type as the user…" : "Switch to Live Chat to type";
  updateLangPill();

  if (isLive) {
    initLiveConversation();
  } else {
    renderScriptUpTo(1);
  }
}

function syncInputIcons() {
  const hasText = els.chatInput.value.trim().length > 0;
  els.micIcon.style.display = hasText ? "none" : "block";
  els.sendIcon.style.display = hasText ? "block" : "none";
}
