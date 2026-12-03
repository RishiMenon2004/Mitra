/* =====================================================================
   9. EVENT LISTENERS & KEYBOARD SHORTCUTS
   ===================================================================== */
els.modeLiveBtn.addEventListener("click", () => setMode("live"));
els.modeScriptBtn.addEventListener("click", () => setMode("script"));

// Scripted controls (Panel + On-Phone Mobile Bar)
els.nextBtn.addEventListener("click", () => stepNextScriptMessage());
els.prevBtn.addEventListener("click", () => renderScriptUpTo(state.shownCount - 1));
els.playPauseBtn.addEventListener("click", togglePlayPause);
els.restartBtn.addEventListener("click", () => renderScriptUpTo(0));
els.mNextBtn.addEventListener("click", () => stepNextScriptMessage());
els.mPrevBtn.addEventListener("click", () => renderScriptUpTo(state.shownCount - 1));
els.mPlayPauseBtn.addEventListener("click", togglePlayPause);
els.mRestartBtn.addEventListener("click", () => renderScriptUpTo(0));

document.querySelectorAll(".speed-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    state.speed = parseFloat(pill.dataset.speed);
    document.querySelectorAll(".speed-pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
  });
});

// Live AI controls (Google AI Studio)
if ([...els.modelSelect.options].some((o) => o.value === state.model)) {
  els.modelSelect.value = state.model;
} else {
  state.model = "gemini-3.5-flash";
  els.modelSelect.value = state.model;
}
els.apiKeyInput.value = state.apiKey;

els.modelSelect.addEventListener("change", () => {
  state.model = els.modelSelect.value;
  localStorage.setItem("mitra_model", state.model);
  updateApiStatusUI();
});

els.apiKeyInput.addEventListener("input", () => {
  state.apiKey = els.apiKeyInput.value;
  localStorage.setItem("mitra_api_key", state.apiKey);
  updateApiStatusUI();
});

function showTestBanner(msg, type) {
  const b = els.testResultBanner;
  b.style.display = "block";
  b.textContent = msg;
  if (type === "ok") {
    b.style.background = "rgba(34, 197, 94, 0.14)";
    b.style.border = "1px solid rgba(34, 197, 94, 0.35)";
    b.style.color = "#86efac";
  } else if (type === "err") {
    b.style.background = "rgba(239, 68, 68, 0.14)";
    b.style.border = "1px solid rgba(239, 68, 68, 0.35)";
    b.style.color = "#fca5a5";
  } else {
    b.style.background = "rgba(255, 255, 255, 0.06)";
    b.style.border = "1px solid rgba(255, 255, 255, 0.12)";
    b.style.color = "#cbd5e1";
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error(`Request timed out (${Math.round(timeoutMs / 1000)}s). Check your internet connection or try Gemini 3.5 Flash-Lite.`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchAvailableModels(key) {
  const useProxy = !key && state.hasServerKey;
  const url = useProxy
    ? "/api/models"
    : `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}&pageSize=100`;
  const res = await fetchWithTimeout(url, {}, 10000);
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);

  const models = (data.models || [])
    .filter((m) =>
      Array.isArray(m.supportedGenerationMethods) &&
      m.supportedGenerationMethods.includes("generateContent") &&
      /^models\/gemini-/i.test(m.name) &&
      !/embedding|imagen|veo|tts|audio|robotics|computer-use|image/i.test(m.name)
    )
    .map((m) => ({
      id: m.name.replace(/^models\//, ""),
      label: m.displayName ? `${m.displayName} (${m.name.replace(/^models\//, "")})` : m.name.replace(/^models\//, "")
    }));

  models.sort((a, b) => {
    const score = (id) => {
      let s = 0;
      if (/flash/i.test(id) && !/lite/i.test(id)) s += 30;
      else if (/flash-lite/i.test(id)) s += 20;
      else if (/pro/i.test(id)) s += 15;
      if (!/exp|preview|001|002/i.test(id)) s += 10;
      const ver = id.match(/gemini-(\d+(?:\.\d+)?)/i);
      if (ver) s += parseFloat(ver[1]) * 10;
      return s;
    };
    return score(b.id) - score(a.id);
  });

  if (models.length > 0) {
    const prev = state.model;
    els.modelSelect.innerHTML = "";
    models.forEach((m) => {
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = m.label;
      els.modelSelect.appendChild(opt);
    });
    if (models.some((m) => m.id === prev)) {
      els.modelSelect.value = prev;
    } else {
      state.model = models[0].id;
      els.modelSelect.value = state.model;
      localStorage.setItem("mitra_model", state.model);
    }
  }
  return models;
}

els.refreshModelsBtn.addEventListener("click", async () => {
  const key = els.apiKeyInput.value.trim();
  state.apiKey = key;
  if (key) localStorage.setItem("mitra_api_key", key);
  if (!key) await checkServerConfig();
  if (!hasActiveKey()) {
    showTestBanner("Paste your Google AI Studio API key in .env or in the box below first.", "err");
    return;
  }
  els.refreshModelsBtn.disabled = true;
  els.refreshModelsBtn.textContent = "…";
  showTestBanner("Fetching available models from Google AI Studio…", "info");
  try {
    const models = await fetchAvailableModels(key);
    showTestBanner(`✓ Loaded ${models.length} models from your API key.`, "ok");
    updateApiStatusUI();
  } catch (err) {
    showTestBanner(`✗ Could not fetch models: ${err.message}`, "err");
  } finally {
    els.refreshModelsBtn.disabled = false;
    els.refreshModelsBtn.textContent = "↻ Models";
  }
});

async function testGeminiModel(key, modelId) {
  const bodyObj = {
    contents: [{ role: "user", parts: [{ text: "Say OK" }] }],
    generationConfig: { maxOutputTokens: 16 }
  };
  const useProxy = !key && state.hasServerKey;
  const res = useProxy
    ? await fetchWithTimeout("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: modelId, body: bodyObj })
      }, 12000)
    : await fetchWithTimeout(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bodyObj)
        },
        12000
      );
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
  return data;
}

els.testKeyBtn.addEventListener("click", async () => {
  const key = els.apiKeyInput.value.trim();
  state.apiKey = key;
  if (key) localStorage.setItem("mitra_api_key", key);
  if (!key) await checkServerConfig();

  if (!hasActiveKey()) {
    updateApiStatusUI("Paste an AI Studio key first", false);
    showTestBanner("Paste your Google AI Studio API key in .env (or in the box above) first.", "err");
    return;
  }
  els.testKeyBtn.disabled = true;
  els.testKeyBtn.textContent = "Testing…";
  let chosen = els.modelSelect.value || state.model || "gemini-3.5-flash";
  updateApiStatusUI(`Testing ${chosen}…`, false);
  showTestBanner(`Contacting Google AI Studio (${chosen})…`, "info");

  try {
    try {
      await testGeminiModel(key, chosen);
    } catch (firstErr) {
      // If Google suggests a replacement model in the error message, auto-switch and retry once
      const match = String(firstErr.message || "").match(/models\/(gemini-[a-z0-9.\-]+)/i);
      const suggested = match && match[1] !== chosen ? match[1] : null;
      if (!suggested) throw firstErr;

      if (![...els.modelSelect.options].some((o) => o.value === suggested)) {
        const opt = document.createElement("option");
        opt.value = suggested;
        opt.textContent = `${suggested} (Auto-selected)`;
        els.modelSelect.prepend(opt);
      }
      chosen = suggested;
      state.model = chosen;
      els.modelSelect.value = chosen;
      localStorage.setItem("mitra_model", chosen);
      showTestBanner(`Switching to ${chosen} as recommended by Google…`, "info");
      await testGeminiModel(key, chosen);
    }

    updateApiStatusUI(`Connected ✓ (${chosen})`, true);
    showTestBanner(`✓ Connected to Google AI Studio (${chosen}). You can now chat live in the phone!`, "ok");
    els.testKeyBtn.textContent = "✓ OK";
    setTimeout(() => { els.testKeyBtn.textContent = "Test"; }, 2200);
  } catch (err) {
    updateApiStatusUI("Connection failed", false);
    showTestBanner(`✗ ${err.message}`, "err");
    els.testKeyBtn.textContent = "✗ Error";
    setTimeout(() => { els.testKeyBtn.textContent = "Test"; }, 2200);
  } finally {
    els.testKeyBtn.disabled = false;
  }
});

els.liveRestartBtn.addEventListener("click", () => initLiveConversation({ generateOpenerWithAI: false }));
els.liveAiOpenerBtn.addEventListener("click", () => initLiveConversation({ generateOpenerWithAI: true }));

// Chat input sending (Live Mode)
els.chatInput.addEventListener("input", syncInputIcons);
els.chatInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendFromInput();
  }
});

function sendFromInput() {
  if (state.mode !== "live") return;
  const val = els.chatInput.value.trim();
  if (!val) return;
  els.chatInput.value = "";
  syncInputIcons();
  handleLiveUserSend(val);
}

els.sendMicBtn.addEventListener("click", () => {
  if (state.mode !== "live") return;
  if (els.chatInput.value.trim()) {
    sendFromInput();
  } else {
    // Quick simulated voice note prompt
    const note = prompt("Simulate a voice note (type what the user says):");
    if (note && note.trim()) {
      handleLiveUserSend(`[User sent a voice note]: "${note.trim()}"`, {
        displayMsg: {
          from: "user",
          type: "voice",
          duration: "0:08",
          transcript: note.trim(),
          time: currentTimeStr()
        }
      });
    }
  }
});

// Attach menu (Live Mode)
els.attachBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  if (state.mode !== "live") return;
  els.attachMenu.classList.toggle("open");
});

document.addEventListener("click", () => els.attachMenu.classList.remove("open"));

els.attachMenu.querySelectorAll(".attach-item").forEach((item) => {
  item.addEventListener("click", (e) => {
    e.stopPropagation();
    els.attachMenu.classList.remove("open");
    const kind = item.dataset.attach;
    if (kind === "link-bank") {
      openBankFlow();
    } else if (kind === "upload-photo") {
      els.photoUploadInput.value = "";
      els.photoUploadInput.click();
    } else if (kind === "gst-photo") {
      handleLiveUserSend(
        "[User sent a photo of a GST office letter: Form GST ASMT-10 scrutiny intimation showing a ₹7,500 ITC mismatch for August, 30 days to reply, not a penalty.]",
        { displayMsg: { from: "user", type: "photo", caption: "Letter from GST office (ASMT-10)", time: currentTimeStr() } }
      );
    } else if (kind === "bill-photo") {
      handleLiveUserSend(
        "[User sent a photo of their monthly workshop electricity bill for ₹18,400 due on the 15th.]",
        { displayMsg: { from: "user", type: "photo", caption: "Electricity bill — ₹18,400", time: currentTimeStr() } }
      );
    } else if (kind === "voice-note") {
      const note = prompt("Simulate a voice note (type what the user says):");
      if (note && note.trim()) {
        handleLiveUserSend(`[User sent a voice note]: "${note.trim()}"`, {
          displayMsg: { from: "user", type: "voice", duration: "0:09", transcript: note.trim(), time: currentTimeStr() }
        });
      }
    }
  });
});

els.photoUploadInput.addEventListener("change", () => {
  const file = els.photoUploadInput.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const dataUrl = String(reader.result || "");
    const base64 = dataUrl.split(",")[1];
    const mimeType = file.type || "image/jpeg";
    handleLiveUserSend("[User sent a photo of a document or bill and wants to know what it is and what to do.]", {
      displayMsg: { from: "user", type: "photo", imageUrl: dataUrl, caption: file.name, time: currentTimeStr() },
      image: { mimeType, data: base64 }
    });
  };
  reader.readAsDataURL(file);
});

// Chat Light / Dark Theme Toggle (defaults to Dark Mode)
function applyChatTheme(theme) {
  const isDark = theme !== "light";
  els.phoneScreen.classList.toggle("chat-dark", isDark);
  els.themeSunIcon.style.display = isDark ? "block" : "none";
  els.themeMoonIcon.style.display = isDark ? "none" : "block";
  localStorage.setItem("mitra_chat_theme", isDark ? "dark" : "light");
}

applyChatTheme(localStorage.getItem("mitra_chat_theme") || "dark");
els.chatThemeBtn.addEventListener("click", () => {
  const currentlyDark = els.phoneScreen.classList.contains("chat-dark");
  applyChatTheme(currentlyDark ? "light" : "dark");
});

// Hide / Show Presenter Panel (Desktop) & Slide-Over Drawer (Mobile)
function isMobileView() {
  return window.innerWidth <= 820;
}

function openMobileDrawer() {
  els.presenterPanel.classList.add("drawer-open");
  els.drawerBackdrop.classList.add("open");
}

function closeMobileDrawer() {
  els.presenterPanel.classList.remove("drawer-open");
  els.drawerBackdrop.classList.remove("open");
}

function togglePanel() {
  if (isMobileView()) {
    if (els.presenterPanel.classList.contains("drawer-open")) closeMobileDrawer();
    else openMobileDrawer();
  } else {
    els.appShell.classList.toggle("panel-hidden");
  }
}

els.hidePanelBtn.addEventListener("click", () => {
  if (isMobileView()) closeMobileDrawer();
  else togglePanel();
});
els.showPanelFab.addEventListener("click", togglePanel);
els.headerMenuBtn.addEventListener("click", togglePanel);
els.headerBackBtn.addEventListener("click", () => {
  if (isMobileView()) openMobileDrawer();
  else togglePanel();
});
els.drawerBackdrop.addEventListener("click", closeMobileDrawer);

// Presentation Keyboard Shortcuts (disabled while typing or when Ctrl/Cmd/Alt is held)
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = (e.target.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return;

  if (e.key === "h" || e.key === "H") {
    e.preventDefault();
    togglePanel();
    return;
  }

  if (e.key >= "1" && e.key <= "8") {
    e.preventDefault();
    selectScenario(parseInt(e.key, 10) - 1);
    return;
  }

  if (state.mode === "script") {
    if (e.key === "ArrowRight" || e.key === " ") {
      e.preventDefault();
      stepNextScriptMessage();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      renderScriptUpTo(state.shownCount - 1);
    } else if (e.key === "p" || e.key === "P") {
      e.preventDefault();
      togglePlayPause();
    } else if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      renderScriptUpTo(0);
    }
  } else if (e.key === "r" || e.key === "R") {
    e.preventDefault();
    initLiveConversation();
  }
});
