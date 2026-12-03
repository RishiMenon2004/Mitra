/* =====================================================================
   4. HELPERS (Formatting, Time, Typing Delay, SVG)
   ===================================================================== */
function currentTimeStr() {
  const d = new Date();
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
}

function formatChatTextHtml(text) {
  const escaped = escapeHtml(text);
  // Auto-link Indian emergency/helpline numbers & phone numbers (ignoring ₹ amounts, comma-grouped numbers, decimals, or ordinals)
  return escaped.replace(
    /(?<![₹\d,.])(\+91[\s-]?\d{5}[\s-]?\d{5}|1800[\s-]?\d{3}[\s-]?\d{4}|14416|1091|112|108|102|101|100)(?![\d,.]|st|nd|rd|th)/g,
    (match) => `<a class="wa-phone-link" href="tel:${match.replace(/[\s-]/g, "")}">${match}</a>`
  );
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getTypingDurationMs(text) {
  const len = (text || "").length;
  const base = Math.min(1500, Math.max(600, 500 + len * 9));
  return Math.round(base / (state.mode === "script" ? state.speed : 1));
}

function scrollToBottom() {
  requestAnimationFrame(() => {
    els.chatBody.scrollTop = els.chatBody.scrollHeight;
  });
}

function setTyping(active, label = "typing…") {
  state.isTyping = active;
  const idleLabel = state.mode === "live" && state.activeRM
    ? `${state.activeRM.split(",")[0]} (RM) in chat`
    : "online";
  els.headerSubtitle.textContent = active ? label : idleLabel;
  els.headerSubtitle.classList.toggle("is-typing", active);

  const existing = els.messagesContainer.querySelector(".typing-row");
  if (active && !existing) {
    const row = document.createElement("div");
    row.className = "typing-row";
    row.innerHTML = `<div class="typing-bubble"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>`;
    els.messagesContainer.appendChild(row);
    scrollToBottom();
  } else if (!active && existing) {
    existing.remove();
  }
}

function clearTimers() {
  clearTimeout(state.playTimer);
  clearTimeout(state.typingTimer);
  state.playTimer = null;
  state.typingTimer = null;
  setTyping(false);
}
