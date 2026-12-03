/* =====================================================================
   6. SCRIPTED DEMO MODE ENGINE
   ===================================================================== */
function getCurrentScenario() {
  return SCENARIOS[state.scenarioIndex];
}

function updateScriptUI() {
  const sc = getCurrentScenario();
  const total = sc.messages.length;
  const playText = state.isPlaying ? "⏸ Pause" : "▶ Play";
  const prevDisabled = state.shownCount === 0;
  const nextDisabled = state.shownCount >= total || state.isTyping;

  els.progressLabel.textContent = `${state.shownCount} / ${total}`;
  if (els.progressFill) {
    els.progressFill.style.width = `${total ? Math.round((state.shownCount / total) * 100) : 0}%`;
  }
  els.prevBtn.disabled = prevDisabled;
  els.nextBtn.disabled = nextDisabled;
  els.playPauseBtn.textContent = playText;

  // Sync on-phone mobile demo bar
  if (els.mProgressLabel) els.mProgressLabel.textContent = `${state.shownCount}/${total}`;
  if (els.mPrevBtn) els.mPrevBtn.disabled = prevDisabled;
  if (els.mNextBtn) els.mNextBtn.disabled = nextDisabled;
  if (els.mPlayPauseBtn) els.mPlayPauseBtn.textContent = playText;
}

function renderScriptUpTo(count) {
  clearTimers();
  state.isPlaying = false;
  state.shownCount = Math.max(0, Math.min(count, getCurrentScenario().messages.length));
  els.messagesContainer.innerHTML = "";
  lastRenderedSender = null;

  const sc = getCurrentScenario();
  if (state.shownCount === 0) {
    els.messagesContainer.innerHTML = `
      <div class="empty-chat-hint">
        <strong>${escapeHtml(sc.business)} · ${escapeHtml(sc.user)}</strong>
        Press <b>Next (→)</b> or <b>Play (P)</b> to start the conversation.
      </div>
    `;
  } else {
    for (let i = 0; i < state.shownCount; i++) {
      appendMessage(sc.messages[i]);
    }
  }
  updateScriptUI();
}

function stepNextScriptMessage(onDone) {
  const sc = getCurrentScenario();
  if (state.shownCount >= sc.messages.length || state.isTyping) {
    state.isPlaying = false;
    updateScriptUI();
    return;
  }

  const emptyHint = els.messagesContainer.querySelector(".empty-chat-hint");
  if (emptyHint) emptyHint.remove();

  const msg = sc.messages[state.shownCount];
  const needsTyping = msg.from === "mitra" || msg.from === "rm";

  if (needsTyping) {
    const delay = getTypingDurationMs(msg.text || msg.transcript || msg.draft || "");
    setTyping(true, msg.from === "rm" ? `${(msg.name || "RM").split(",")[0]} is typing…` : "typing…");
    updateScriptUI();
    state.typingTimer = setTimeout(() => {
      setTyping(false);
      appendMessage(msg);
      state.shownCount++;
      updateScriptUI();
      if (onDone) onDone();
    }, delay);
  } else {
    appendMessage(msg);
    state.shownCount++;
    updateScriptUI();
    if (onDone) onDone();
  }
}

function scheduleAutoPlayNext() {
  if (!state.isPlaying) return;
  const sc = getCurrentScenario();
  if (state.shownCount >= sc.messages.length) {
    state.isPlaying = false;
    updateScriptUI();
    return;
  }
  const prevMsg = sc.messages[state.shownCount - 1];
  const readPause = prevMsg
    ? Math.min(1800, Math.max(650, ((prevMsg.text || prevMsg.transcript || "").length * 14))) / state.speed
    : 350;

  state.playTimer = setTimeout(() => {
    if (!state.isPlaying) return;
    stepNextScriptMessage(() => {
      if (state.isPlaying) scheduleAutoPlayNext();
    });
  }, readPause);
}

function togglePlayPause() {
  if (state.mode !== "script") return;
  const sc = getCurrentScenario();
  if (state.isPlaying) {
    state.isPlaying = false;
    clearTimers();
    updateScriptUI();
  } else {
    if (state.shownCount >= sc.messages.length) {
      renderScriptUpTo(0);
    }
    state.isPlaying = true;
    updateScriptUI();
    stepNextScriptMessage(() => {
      if (state.isPlaying) scheduleAutoPlayNext();
    });
  }
}
