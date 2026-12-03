/* ---------- Flow UI ---------- */
const bankFlow = { step: "choose", method: null, mobile: "", bank: null, accounts: [], loan: null };

function openBankFlow() {
  if (state.mode !== "live") return;
  if (state.linked) { openLinkedAccountSheet(); return; }
  Object.assign(bankFlow, { step: "choose", method: null, mobile: "", bank: null, accounts: [], loan: null, busy: false, lang: flowLocale() });
  els.bankFlow.classList.add("open");
  renderBankFlow();
}

// Closing after a successful link (X or "Back to chat") hands the data to Mitra.
function closeBankFlow() {
  const linkedNow = bankFlow.step === "done" && state.linked;
  els.bankFlow.classList.remove("open");
  bankFlow.step = "closed";
  if (linkedNow) announceBankLinked();
}

function setBankFlowStep(step) {
  bankFlow.step = step;
  renderBankFlow();
}

const maskMobile = (m) => `+91 ${m.slice(0, 2)}••••••${m.slice(-2)}`;

function renderBankFlow() {
  const f = bankFlow;
  const T = flowText(f.lang);
  const title = { flexiloans: T.title_flexiloans, aa: T.title_aa, pdf: T.title_pdf }[f.method] || T.title_choose;
  els.bankFlowTitle.textContent = title;
  els.bankFlowSub.textContent = f.method === "aa" ? T.sub_aa : "Mitra by FlexiLoans";
  els.bankFlow.lang = f.lang || "en";
  els.bankFlowBack.style.visibility = ["choose", "fetching", "done"].includes(f.step) ? "hidden" : "visible";
  const body = els.bankFlowBody, foot = els.bankFlowFooter;
  foot.innerHTML = "";
  const button = (label, { secondary = false, disabled = false } = {}) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `bf-btn${secondary ? " secondary" : ""}`;
    b.textContent = label;
    b.disabled = disabled;
    foot.appendChild(b);
    return b;
  };
  const progress = (steps, gap, isCurrent) => {
    body.innerHTML = `<div class="bf-progress">${steps.map((s) => `<div class="bf-progress-row"><span class="bf-spinner"></span><span>${escapeHtml(s)}</span></div>`).join("")}</div>`;
    const rows = [...body.querySelectorAll(".bf-progress-row")];
    rows.forEach((row, i) => setTimeout(() => {
      if (!isCurrent()) return;
      row.classList.add("done");
      row.querySelector(".bf-spinner").outerHTML = `<span class="bf-tick">✓</span>`;
      if (i === rows.length - 1) setTimeout(() => finishSimulatedLink(), 350);
    }, gap * (i + 1)));
  };

  if (f.step === "choose") {
    body.innerHTML = `
      <div class="bf-lead">${T.choose_lead}</div>
      <button type="button" class="bf-option" data-method="flexiloans">
        <span class="bf-option-icon">🏢</span>
        <span><span class="bf-option-title">${T.opt_fl_title}</span>
        <span class="bf-option-desc">${T.opt_fl_desc}</span></span>
      </button>
      <button type="button" class="bf-option" data-method="aa">
        <span class="bf-option-icon">🏦</span>
        <span><span class="bf-option-title">${T.opt_aa_title} <span class="bf-badge">${T.badge_rbi}</span></span>
        <span class="bf-option-desc">${T.opt_aa_desc}</span></span>
      </button>
      <button type="button" class="bf-option" data-method="pdf">
        <span class="bf-option-icon">📄</span>
        <span><span class="bf-option-title">${T.opt_pdf_title}</span>
        <span class="bf-option-desc">${T.opt_pdf_desc}</span></span>
      </button>
      <div class="bf-trust">🔒 <span>${T.trust_choose}</span></div>`;
    body.querySelectorAll(".bf-option").forEach((opt) => opt.addEventListener("click", () => {
      f.method = opt.dataset.method;
      setBankFlowStep(f.method === "pdf" ? "pdf" : "mobile");
    }));
    return;
  }

  if (f.step === "mobile") {
    const isAA = f.method === "aa";
    body.innerHTML = `
      <label class="bf-label" for="bfMobile">${isAA ? T.mobile_label_aa : T.mobile_label_fl}</label>
      <div class="bf-phone"><span>+91</span><input id="bfMobile" class="bf-input" inputmode="numeric" maxlength="10" placeholder="98765 43210" value="${escapeHtml(f.mobile)}" /></div>
      ${isAA ? `<div class="bf-label">${T.choose_bank}</div><div class="bf-banks">${AA_BANKS.map((b) => `<button type="button" class="bf-chip${f.bank === b ? " selected" : ""}" data-bank="${escapeHtml(b)}">${escapeHtml(b)}</button>`).join("")}</div>` : ""}
      <div class="bf-hint">${T.demo_mobile}</div>`;
    const next = button(T.send_otp, { disabled: true });
    const input = body.querySelector("#bfMobile");
    const update = () => {
      f.mobile = input.value.replace(/\D/g, "").slice(0, 10);
      input.value = f.mobile;
      next.disabled = f.mobile.length !== 10 || (isAA && !f.bank);
    };
    input.addEventListener("input", update);
    body.querySelectorAll(".bf-chip").forEach((chip) => chip.addEventListener("click", () => {
      f.bank = chip.dataset.bank;
      body.querySelectorAll(".bf-chip").forEach((c) => c.classList.toggle("selected", c === chip));
      update();
    }));
    next.addEventListener("click", () => setBankFlowStep("otp"));
    update();
    setTimeout(() => input.focus(), 50);
    return;
  }

  if (f.step === "otp") {
    body.innerHTML = `
      <div class="bf-lead">${escapeHtml(T.otp_lead(maskMobile(f.mobile), f.method === "aa"))}</div>
      <input id="bfOtp" class="bf-input bf-otp" inputmode="numeric" maxlength="6" placeholder="••••••" autocomplete="one-time-code" />
      <div class="bf-hint">${T.demo_otp}</div>
      <div class="bf-error" id="bfOtpErr"></div>`;
    const verify = button(T.verify, { disabled: true });
    const input = body.querySelector("#bfOtp");
    input.addEventListener("input", () => {
      input.value = input.value.replace(/\D/g, "").slice(0, 6);
      verify.disabled = input.value.length !== 6;
    });
    verify.addEventListener("click", () => {
      verify.disabled = true;
      verify.innerHTML = `<span class="bf-spinner"></span>`;
      setTimeout(() => {
        const rand = seededRandom(hashString(f.mobile + (f.bank || "")));
        const mask = () => String(1000 + Math.floor(rand() * 9000));
        if (f.method === "aa") {
          f.accounts = [
            { type: "Current A/c", mask: mask(), checked: true },
            { type: "Savings A/c", mask: mask(), checked: false }
          ];
          setBankFlowStep("accounts");
        } else {
          const banks = ["HDFC Bank", "Axis Bank", "ICICI Bank", "SBI", "Kotak Mahindra Bank"];
          f.bank = banks[Math.floor(rand() * banks.length)];
          f.accounts = [{ type: "Current A/c", mask: mask(), checked: true }];
          f.loan = { id: `FLWC${String(Math.floor(rand() * 9e6) + 1e6)}`, dueDay: 5, months: 6 + Math.floor(rand() * 12) };
          setBankFlowStep("flexiloans-found");
        }
      }, 900);
    });
    setTimeout(() => input.focus(), 50);
    return;
  }

  if (f.step === "accounts") {
    body.innerHTML = `
      <div class="bf-lead">${escapeHtml(T.accounts_lead(f.bank, maskMobile(f.mobile)))}</div>
      ${f.accounts.map((a, i) => `
        <label class="bf-account"><input type="radio" name="bfAcct" value="${i}" ${a.checked ? "checked" : ""} />
          <span><span class="bf-option-title">${escapeHtml(f.bank)} · ${a.type}</span><span class="bf-option-desc">••••${a.mask}</span></span>
        </label>`).join("")}`;
    body.querySelectorAll("input[name=bfAcct]").forEach((r) => r.addEventListener("change", () => {
      f.accounts.forEach((a, i) => (a.checked = String(i) === r.value));
    }));
    button(T.continue).addEventListener("click", () => setBankFlowStep("consent"));
    return;
  }

  if (f.step === "flexiloans-found") {
    const acct = f.accounts[0];
    body.innerHTML = `
      <div class="bf-done-icon small">✓</div>
      <div class="bf-lead center">${T.fl_welcome}</div>
      <div class="bf-card">
        <div class="bf-row"><span>${T.row_loan}</span><span>${f.loan.id}</span></div>
        <div class="bf-row"><span>${T.row_bank}</span><span>${escapeHtml(f.bank)} ••${acct.mask}</span></div>
        <div class="bf-row"><span>${T.row_via}</span><span>${T.via_aa}</span></div>
      </div>
      <div class="bf-hint">${T.fl_hint}</div>`;
    button(T.continue).addEventListener("click", () => setBankFlowStep("consent"));
    return;
  }

  if (f.step === "consent") {
    const acct = f.accounts.find((a) => a.checked) || f.accounts[0];
    const till = new Date(Date.now() + 365 * DAY_MS);
    let tillText;
    try { tillText = till.toLocaleDateString(`${f.lang || "en"}-IN`, { day: "numeric", month: "short", year: "numeric" }); } catch { tillText = fmtDate(till); }
    body.innerHTML = `
      <div class="bf-lead">${T.consent_lead}</div>
      <div class="bf-card">
        <div class="bf-row"><span>${T.c_account}</span><span>${escapeHtml(f.bank)} ${acct.type} ••${acct.mask}</span></div>
        <div class="bf-row"><span>${T.c_purpose}</span><span>${T.v_purpose}</span></div>
        <div class="bf-row"><span>${T.c_what}</span><span>${T.v_what}</span></div>
        <div class="bf-row"><span>${T.c_period}</span><span>${T.v_period}</span></div>
        <div class="bf-row"><span>${T.c_freq}</span><span>${T.v_freq}</span></div>
        <div class="bf-row"><span>${T.c_valid}</span><span>${escapeHtml(tillText)}</span></div>
      </div>
      <div class="bf-trust">🔒 <span>${T.consent_trust}</span></div>`;
    const approve = button(T.approve);
    const reject = button(T.reject, { secondary: true });
    approve.addEventListener("click", () => {
      f.validTill = till;
      f.account = acct;
      setBankFlowStep("fetching");
    });
    reject.addEventListener("click", () => {
      closeBankFlow();
      appendMessage({ type: "divider", text: T.div_cancel });
      state.liveHistory.push({ role: "user", content: "[System: The user started linking their bank account but rejected the consent. Do not push it again; work with numbers they type.]" });
    });
    return;
  }

  if (f.step === "fetching") {
    progress([T.s_approved, T.s_fetching(f.bank), T.s_reading, T.s_preparing], 550, () => f.step === "fetching");
    return;
  }

  if (f.step === "pdf") {
    body.innerHTML = `
      <div class="bf-lead">${T.pdf_lead}</div>
      <label class="bf-drop" for="bfPdfInput">
        <span style="font-size:28px">📄</span>
        <span class="bf-option-title">${T.pdf_choose}</span>
        <span class="bf-option-desc">${T.pdf_limit}</span>
      </label>
      <input type="file" id="bfPdfInput" accept="application/pdf" style="display:none" />
      <div class="bf-hint center">${T.pdf_demo}</div>
      <div class="bf-trust">🔒 <span>${T.pdf_trust}</span></div>`;
    body.querySelector("#bfPdfInput").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (file) readStatementPdf(file.name);
    });
    button(T.pdf_sample, { secondary: true }).addEventListener("click", () => readStatementPdf("SBI_statement_Jun-Nov.pdf"));
    return;
  }

  if (f.step === "pdf-reading") {
    progress([T.s_opening(f.fileName), T.s_reading, T.s_preparing], 700, () => f.step === "pdf-reading");
    return;
  }

  if (f.step === "done") {
    const l = state.linked;
    body.innerHTML = `
      <div class="bf-done-icon">✓</div>
      <div class="bf-lead center"><b>${escapeHtml(l.bank)} ${escapeHtml(l.accountType)} ••${escapeHtml(l.mask)}</b><br>${l.method === "pdf" ? T.done_read : T.done_linked}</div>
      <div class="bf-hint center">${T.done_hint}</div>`;
    button(T.back).addEventListener("click", closeBankFlow);
  }
}

function finishSimulatedLink() {
  const f = bankFlow;
  if (f.step !== "fetching" && f.step !== "pdf-reading") return; // closed while fetching
  if (f.method === "pdf") {
    f.bank = "SBI";
    f.accounts = [{ type: "Current A/c", mask: String(1000 + (hashString(f.fileName || "") % 9000)), checked: true }];
  }
  const acct = f.account || f.accounts[0];
  const profile = pickBusinessProfile();
  const seed = hashString(`${f.mobile}|${f.bank}|${acct.mask}|${profile.kind}`);
  let loan = null;
  if (f.method === "flexiloans") {
    const monthlyIn = profile.streams.filter((s) => s.dir === "in").reduce((a, s) => a + (s.avg * 30) / (s.every || 30), 0);
    loan = { ...f.loan, emi: Math.round((monthlyIn * 0.07) / 500) * 500, topUp: Math.max(1, Math.round((monthlyIn * 0.6) / 50000) * 0.5) };
  }
  const data = generateBankData({ seed, profile, loan });
  state.linked = {
    method: f.method,
    methodText: f.method === "flexiloans" ? "through their FlexiLoans account (bank on their loan, via Account Aggregator)"
      : f.method === "pdf" ? "by uploading a bank statement PDF (a one-time snapshot: no new transactions will show up)" : "via Account Aggregator",
    bank: f.bank,
    accountType: acct.type,
    mask: acct.mask,
    validTill: f.validTill,
    balance: data.balance,
    txns: data.txns.slice().reverse(),
    summaryText: summarizeGeneratedData(data),
    loanText: loan
      ? `Loan: Active FlexiLoans working capital loan ${loan.id}, EMI ${inr(loan.emi)} auto-debited on the ${ordinal(loan.dueDay)} of every month (paid on time for ${loan.months} months). Pre-approved top-up limit ₹${loan.topUp} lakh.`
      : ""
  };
  setBankFlowStep("done");
}

// Demo: the statement isn't really read; the same per-business sample data is used.
function readStatementPdf(fileName) {
  bankFlow.fileName = fileName;
  setBankFlowStep("pdf-reading");
}

async function announceBankLinked() {
  const l = state.linked;
  if (!l) return;
  refreshLiveContext();
  const T = flowText(bankFlow.lang);
  appendMessage({ type: "divider", text: `🔒 ${l.bank} ••${l.mask} ${l.method === "pdf" ? T.shared_word : T.linked_word} · ${T.readonly}` });
  while (state.liveBusy) await new Promise((r) => setTimeout(r, 250));
  handleLiveUserSend(
    `[System: The user just ${l.method === "pdf" ? "uploaded a bank statement PDF for" : "linked"} their ${l.bank} account ••${l.mask}${l.method === "flexiloans" ? " through their FlexiLoans login (Loan details are now in User Context too)" : ""}. Thank them in a few words in the language of their latest message, then share ONE specific, useful thing you noticed in the Bank summary (for example a regular party paying later than usual, a returned cheque, or a big payment coming up against the balance) and ask if they want to look into it. ONE short message. Quote only numbers from User Context.]`,
    { silent: true, enableSearch: false, cta: "view-bank" }
  );
}

function openLinkedAccountSheet() {
  const l = state.linked;
  if (!l) { openBankFlow(); return; }
  const T = flowText();
  els.sourcesSheetBackdrop.querySelector(".sheet-title").textContent = `${l.bank} ${l.accountType} ••${l.mask}`;
  els.sourcesSheetBackdrop.querySelector(".sheet-sub").textContent =
    `${l.method === "pdf" ? T.via_pdf_sub : l.method === "flexiloans" ? T.via_fl_sub : T.via_aa_sub} · ${T.readonly}`;
  const rows = l.txns.slice(0, 25).map((t) => `
    <div class="bank-txn">
      <div class="bank-txn-main">
        <div class="bank-txn-label">${escapeHtml(t.label || t.narration)}</div>
        <div class="bank-txn-narr">${escapeHtml(fmtDay(t.date))} · ${escapeHtml(t.narration || "")}</div>
      </div>
      <div class="bank-txn-amt ${t.amount > 0 ? "in" : "out"}">${t.amount > 0 ? "+" : "−"}${inr(t.amount)}</div>
    </div>`).join("");
  els.sourcesSheetList.innerHTML = `
    <div class="bank-balance"><span>${l.method === "pdf" ? T.bal_closing : T.bal_avail}</span><b>${inr(l.balance)}</b></div>
    <div class="bank-section-label">${T.recent}</div>
    ${rows || `<div class="bf-hint">${T.no_txns}</div>`}
    <button type="button" class="bank-unlink-btn" id="bankUnlinkBtn">${l.method === "pdf" ? T.remove_stmt : T.unlink}</button>`;
  els.sourcesSheetList.querySelector("#bankUnlinkBtn").addEventListener("click", unlinkBank);
  els.sourcesSheetBackdrop.classList.add("open");
}

function unlinkBank() {
  const l = state.linked;
  if (!l) return;
  state.linked = null;
  refreshLiveContext();
  closeSourcesSheet();
  appendMessage({ type: "divider", text: `${l.bank} ••${l.mask} ${flowText().unlinked_tail}` });
  state.liveHistory.push({ role: "user", content: `[System: The user unlinked their ${l.bank} account. Forget all its numbers and never quote them again unless they link it again.]` });
}

els.bankFlowClose.addEventListener("click", closeBankFlow);
els.bankFlowBack.addEventListener("click", () => {
  const back = { mobile: "choose", pdf: "choose", otp: "mobile", accounts: "mobile", "flexiloans-found": "mobile",
    consent: bankFlow.method === "aa" ? "accounts" : "flexiloans-found" }[bankFlow.step];
  if (!back) return;
  if (back === "choose") bankFlow.method = null;
  setBankFlowStep(back);
});
