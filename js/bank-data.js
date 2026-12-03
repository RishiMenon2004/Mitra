/* =====================================================================
   8. BANK LINKING (WhatsApp Flow style)
   Three ways to let Mitra see the user's bank transactions:
   - FlexiLoans account: existing customers log in with mobile + OTP and reuse the bank on their loan
   - Account Aggregator (RBI regulated, consent based): pick bank, OTP, choose account, approve consent
   - Bank statement PDF: read for real by Gemini and turned into a summary
   The FlexiLoans and AA paths are simulated for the demo: transactions are generated per business type.
   ===================================================================== */
const AA_BANKS = ["SBI", "HDFC Bank", "ICICI Bank", "Axis Bank", "Bank of Baroda", "Canara Bank",
  "Kotak Mahindra Bank", "Punjab National Bank", "Union Bank of India", "Karur Vysya Bank", "IndusInd Bank", "Federal Bank"];

// Regular money in / out per business type. every = days between payments, day = day of month,
// weekday = 0 Sun ... 6 Sat. late = a regular party that has stopped paying lately, bounce = one cheque returned.
const BUSINESS_PROFILES = [
  { kind: "textile", match: /textile|powerloom|loom|saree|sari|cloth|fabric|garment|yarn|hosiery|tape|weav|dye|kapda|kapde|कपड़|साड़ी|पावरलूम|துணி|விசைத்தறி|டெக்ஸ்டைல்|వస్త్ర|బట్ట|ಬಟ್ಟೆ|ಜವಳಿ|કાપડ|સાડી|ਕੱਪੜ|কাপড়|শাড়ি|തുണി/i, festive: 1.3, streams: [
    { party: "Murugan Textiles", dir: "in", every: 7, avg: 52000, channel: "NEFT", late: true },
    { party: "Sri Lakshmi Fabrics", dir: "in", every: 14, avg: 64000, channel: "CHQ", bounce: true },
    { party: "Annapoorna Garments", dir: "in", every: 10, avg: 28000, channel: "UPI" },
    { party: "Kongu Yarn Traders", label: "yarn supplier", dir: "out", every: 15, avg: 58000, channel: "NEFT" },
    { party: "Staff salary", label: "weekly staff salary (cash withdrawal)", dir: "out", weekday: 6, avg: 46000, channel: "CASH" },
    { party: "Dye & chemicals supplier", dir: "out", every: 20, avg: 30000, channel: "UPI" },
    { party: "Electricity board", label: "electricity bill", dir: "out", day: 12, avg: 18400, channel: "BILLPAY" },
    { party: "Shed rent", dir: "out", day: 3, avg: 15000, channel: "UPI", fixed: true },
    { party: "Self transfer", label: "money taken out for home", dir: "out", every: 10, avg: 15000, channel: "IMPS" }
  ] },
  { kind: "transport", match: /transport|truck|tempo|lorry|logistic|fleet|cab|taxi|courier|tanker|tractor|gaadi|gadi|ट्रांसपोर्ट|ट्रक|टेम्पो|गाड़ी|டிரான்ஸ்போர்ட்|லாரி|ட்ரக்|ట్రాన్స్‌పోర్ట్|లారీ|ಲಾರಿ|ಟ್ರಾನ್ಸ್‌ಪೋರ್ಟ್|ટ્રાન્સપોર્ટ|ટ્રક|ট্রান্সপোর্ট|ট্রাক|ਟਰਾਂਸਪੋਰਟ|ਟਰੱਕ|ലോറി/i, streams: [
    { party: "Shree Ganesh Logistics", dir: "in", every: 10, avg: 62000, channel: "NEFT", late: true },
    { party: "Mahalaxmi Cement Agency", dir: "in", every: 15, avg: 85000, channel: "CHQ", bounce: true },
    { party: "Patel Agro Traders", dir: "in", every: 12, avg: 40000, channel: "UPI" },
    { party: "Diesel pump", label: "diesel at the pump (UPI)", dir: "out", every: 2, avg: 9500, channel: "UPI" },
    { party: "FASTag recharge", dir: "out", every: 7, avg: 6500, channel: "UPI" },
    { party: "Driver salary", dir: "out", day: 1, avg: 120000, channel: "IMPS", fixed: true },
    { party: "Vehicle loan EMI", label: "truck loan EMI (other lender)", dir: "out", day: 10, avg: 48000, channel: "ACH", fixed: true },
    { party: "Tyres & repairs", dir: "out", every: 15, avg: 25000, channel: "UPI" },
    { party: "Self transfer", label: "money taken out for home", dir: "out", every: 10, avg: 15000, channel: "IMPS" }
  ] },
  { kind: "food", match: /restaurant|hotel|dhaba|cater|food|sweet|bakery|tiffin|canteen|mess|cafe|tea|juice|snack|biryani|khana|dhaba|होटल|ढाबा|खाना|मिठाई|केटरिंग|ஹோட்டல்|உணவ|கேட்டரிங்|హోటల్|ಹೋಟೆಲ್|ಉಪಾಹಾರ|હોટલ|નાસ્તા|ਢਾਬਾ|হোটেল|মিষ্টি|ഹോട്ടൽ/i, festive: 1.25, streams: [
    { party: "Swiggy settlement", dir: "in", every: 7, avg: 38000, channel: "NEFT" },
    { party: "Zomato settlement", dir: "in", every: 7, avg: 26000, channel: "NEFT" },
    { party: "QR collections", label: "walk-in customers paying by UPI QR", dir: "in", every: 1, avg: 4800, channel: "QR" },
    { party: "Green Valley School", label: "Green Valley School (canteen contract)", dir: "in", every: 15, avg: 45000, channel: "NEFT", late: true },
    { party: "Anand Provision Stores", label: "grocery supplier", dir: "out", every: 4, avg: 14000, channel: "UPI" },
    { party: "Vegetable mandi", dir: "out", every: 2, avg: 3800, channel: "UPI" },
    { party: "Dairy (milk & paneer)", dir: "out", every: 3, avg: 4200, channel: "UPI" },
    { party: "Gas cylinder agency", dir: "out", every: 7, avg: 9000, channel: "UPI" },
    { party: "Staff salary", dir: "out", day: 1, avg: 140000, channel: "IMPS", fixed: true },
    { party: "Shop rent", dir: "out", day: 5, avg: 45000, channel: "UPI", fixed: true },
    { party: "Electricity board", label: "electricity bill", dir: "out", day: 14, avg: 21000, channel: "BILLPAY" },
    { party: "Self transfer", label: "money taken out for home", dir: "out", every: 10, avg: 12000, channel: "IMPS" }
  ] },
  { kind: "workshop", match: /workshop|garage|repair|fabricat|engineer|machine|lathe|weld|auto|spare|foundry|cnc|furniture|carpent|वर्कशॉप|गैराज|मशीन|ஒர்க்ஷாப்|பட்டறை|கேரேஜ்|వర్క్‌షాప్|ಗ್ಯಾರೇಜ್|ವರ್ಕ್‌ಶಾಪ್|વર્કશોપ|ગેરેજ|ਵਰਕਸ਼ਾਪ|ਗੈਰਾਜ|ওয়ার্কশপ|গ্যারেজ/i, streams: [
    { party: "Bharat Auto Components", dir: "in", every: 12, avg: 68000, channel: "NEFT", late: true },
    { party: "Sri Venkateshwara Engineering", dir: "in", every: 15, avg: 54000, channel: "CHQ", bounce: true },
    { party: "Walk-in customers", label: "walk-in customers (UPI)", dir: "in", every: 2, avg: 4500, channel: "UPI" },
    { party: "Kumar Fabricators", dir: "in", every: 20, avg: 40000, channel: "NEFT" },
    { party: "Steel & metal traders", dir: "out", every: 10, avg: 52000, channel: "NEFT" },
    { party: "Staff salary", label: "weekly staff salary", dir: "out", weekday: 6, avg: 28000, channel: "CASH" },
    { party: "Tools & consumables", dir: "out", every: 14, avg: 12000, channel: "UPI" },
    { party: "Electricity board", label: "electricity bill", dir: "out", day: 12, avg: 24000, channel: "BILLPAY" },
    { party: "Workshop rent", dir: "out", day: 5, avg: 18000, channel: "UPI", fixed: true },
    { party: "Self transfer", label: "money taken out for home", dir: "out", every: 10, avg: 15000, channel: "IMPS" }
  ] },
  { kind: "retail", match: /kirana|grocer|shop|store|retail|wholesale|medical|pharma|chemist|hardware|mobile|electronic|stationer|footwear|jewel|dukan|dukaan|दुकान|किराना|स्टोर|கடை|மளிகை|దుకాణం|కిరాణా|ಅಂಗಡಿ|ದಿನಸಿ|દુકાન|કરિયાણા|ਦੁਕਾਨ|ਕਰਿਆਨਾ|দোকান|মুদি|കട/i, festive: 1.2, streams: [
    { party: "QR collections", label: "customers paying by UPI QR", dir: "in", every: 1, avg: 9500, channel: "QR" },
    { party: "Card settlement", label: "card machine (POS) settlement", dir: "in", every: 2, avg: 8000, channel: "POS" },
    { party: "Gupta Hotel", label: "Gupta Hotel (credit customer)", dir: "in", every: 10, avg: 22000, channel: "UPI", late: true },
    { party: "Sai Caterers", label: "Sai Caterers (credit customer)", dir: "in", every: 20, avg: 30000, channel: "CHQ", bounce: true },
    { party: "Shiv Shakti Distributors", label: "main distributor", dir: "out", every: 5, avg: 38000, channel: "NEFT" },
    { party: "Hindustan Wholesale Mart", label: "wholesale supplier", dir: "out", every: 10, avg: 42000, channel: "NEFT" },
    { party: "Staff salary", dir: "out", day: 1, avg: 36000, channel: "IMPS", fixed: true },
    { party: "Shop rent", dir: "out", day: 5, avg: 30000, channel: "UPI", fixed: true },
    { party: "Electricity board", label: "electricity bill", dir: "out", day: 15, avg: 6500, channel: "BILLPAY" },
    { party: "GST payment", dir: "out", day: 20, avg: 14000, channel: "NEFT" },
    { party: "Self transfer", label: "money taken out for home", dir: "out", every: 7, avg: 10000, channel: "IMPS" }
  ] },
  { kind: "clinic", match: /clinic|doctor|hospital|dental|dentist|diagnostic|lab|nursing|physio|ayurved|homeo|dawakhana|क्लिनिक|डॉक्टर|अस्पताल|கிளினிக்|மருத்துவ|క్లినిక్|ಕ್ಲಿನಿಕ್|ક્લિનિક|ਕਲੀਨਿਕ|ক্লিনিক|ക്ലിനിക്/i, streams: [
    { party: "Patient payments", label: "patients paying by UPI QR", dir: "in", every: 1, avg: 7500, channel: "QR" },
    { party: "Card settlement", label: "card machine (POS) settlement", dir: "in", every: 3, avg: 12000, channel: "POS" },
    { party: "Insurance TPA claims", dir: "in", every: 15, avg: 55000, channel: "NEFT", late: true },
    { party: "Medisure Pharma Distributors", label: "medicine supplier", dir: "out", every: 10, avg: 42000, channel: "NEFT" },
    { party: "Lab consumables", dir: "out", every: 15, avg: 18000, channel: "UPI" },
    { party: "Staff salary", dir: "out", day: 1, avg: 140000, channel: "IMPS", fixed: true },
    { party: "Clinic rent", dir: "out", day: 5, avg: 40000, channel: "UPI", fixed: true },
    { party: "Electricity board", label: "electricity bill", dir: "out", day: 12, avg: 12000, channel: "BILLPAY" },
    { party: "Self transfer", label: "money taken out for home", dir: "out", every: 10, avg: 25000, channel: "IMPS" }
  ] },
  { kind: "general", match: /.^/, streams: [
    { party: "Ramesh Traders", dir: "in", every: 9, avg: 48000, channel: "NEFT", late: true },
    { party: "Sai Enterprises", dir: "in", every: 14, avg: 52000, channel: "CHQ", bounce: true },
    { party: "QR collections", label: "customers paying by UPI QR", dir: "in", every: 1, avg: 3500, channel: "QR" },
    { party: "Krishna Agencies", dir: "in", every: 20, avg: 36000, channel: "UPI" },
    { party: "Om Traders", label: "main supplier", dir: "out", every: 7, avg: 46000, channel: "NEFT" },
    { party: "Staff salary", dir: "out", day: 1, avg: 85000, channel: "IMPS", fixed: true },
    { party: "Shop rent", dir: "out", day: 5, avg: 20000, channel: "UPI", fixed: true },
    { party: "Electricity board", label: "electricity bill", dir: "out", day: 12, avg: 9000, channel: "BILLPAY" },
    { party: "Transport & courier", dir: "out", every: 8, avg: 6000, channel: "UPI" },
    { party: "Self transfer", label: "money taken out for home", dir: "out", every: 10, avg: 15000, channel: "IMPS" }
  ] }
];

const DAY_MS = 86400000;
const inr = (n) => `₹${Math.round(Math.abs(n)).toLocaleString("en-IN")}`;
const fmtDay = (d) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const fmtDate = (d) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const atNoon = (d) => { const x = new Date(d); x.setHours(12, 0, 0, 0); return x; };
const ordinal = (n) => `${n}${[, "st", "nd", "rd"][(n % 100 >> 3 ^ 1) && n % 10] || "th"}`;

function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(s) {
  let h = 2166136261;
  for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

// Pick the business type from what the user has told Mitra so far.
function pickBusinessProfile() {
  const said = state.liveHistory
    .filter((m) => m.role === "user" && !/^\[System:/.test(m.content || ""))
    .map((m) => m.content).join(" ");
  return BUSINESS_PROFILES.find((p) => p.match.test(said)) || BUSINESS_PROFILES[BUSINESS_PROFILES.length - 1];
}

function bankNarration(s, dir, rand) {
  const ref = String(Math.floor(rand() * 9e11) + 1e11);
  const P = s.party.toUpperCase().replace(/[^A-Z0-9 ]/g, "").replace(/\s+/g, " ").slice(0, 22);
  switch (s.channel) {
    case "UPI": return `UPI/${dir === "in" ? "CR" : "DR"}/${ref}/${P}`;
    case "NEFT": return `NEFT ${dir === "in" ? "CR" : "DR"}-${P}-${ref.slice(0, 8)}`;
    case "IMPS": return `IMPS/P2A/${ref}/${P}`;
    case "CHQ": return `CHQ DEP-${ref.slice(0, 6)}-${P}`;
    case "CASH": return `CASH WDL SELF-${ref.slice(0, 6)}`;
    case "BILLPAY": return `BILLPAY/${P}/${ref.slice(0, 10)}`;
    case "ACH": return `ACH DR ${P}/${ref.slice(0, 9)}`;
    case "QR": return `UPI QR SETTLEMENT/${ref.slice(0, 10)}`;
    case "POS": return `POS SETTLEMENT/${ref.slice(0, 8)}`;
    default: return `${P}/${ref.slice(0, 8)}`;
  }
}

// Six months of realistic transactions for the user's business type.
function generateBankData({ seed, profile, loan }) {
  const rand = seededRandom(seed);
  const today = atNoon(new Date());
  const start = new Date(today.getFullYear(), today.getMonth() - 5, 1, 12);
  const streams = profile.streams.map((s) => ({ ...s }));
  if (loan) streams.push({ party: "FlexiLoans EMI", label: "FlexiLoans EMI (auto-debit)", dir: "out", day: loan.dueDay, avg: loan.emi, channel: "ACH", fixed: true });
  // Scale the flexible spending so a normal month leaves a little money over (about 4%).
  const perMonth = (s) => (s.day ? s.avg : s.weekday !== undefined ? s.avg * 4.35 : (s.avg * 30.4) / s.every);
  const sum = (list) => list.reduce((a, s) => a + perMonth(s), 0);
  const monthlyIn = sum(streams.filter((s) => s.dir === "in"));
  const fixedOut = sum(streams.filter((s) => s.dir === "out" && s.fixed));
  const flexOut = streams.filter((s) => s.dir === "out" && !s.fixed);
  const scale = Math.max(0.3, (monthlyIn * 0.96 - fixedOut) / Math.max(1, sum(flexOut)));
  flexOut.forEach((s) => (s.avg = Math.round((s.avg * scale) / 100) * 100));
  const season = (d) => (profile.festive && (d.getMonth() === 9 || d.getMonth() === 10) ? profile.festive : 1);
  const txns = [];

  for (const s of streams) {
    const dates = [];
    if (s.day) {
      for (let m = 0; m < 6; m++) {
        const d = new Date(start.getFullYear(), start.getMonth() + m, s.day + (s.fixed ? 0 : Math.floor(rand() * 3) - 1), 12);
        if (d >= start && d <= today) dates.push(d);
      }
    } else if (s.weekday !== undefined) {
      for (let d = new Date(start); d <= today; d = new Date(d.getTime() + DAY_MS)) if (d.getDay() === s.weekday) dates.push(atNoon(d));
    } else {
      let t = start.getTime() + rand() * s.every * DAY_MS;
      while (t <= today.getTime()) {
        dates.push(atNoon(t));
        t += (s.every <= 2 ? s.every : s.every + (rand() * 2 - 1) * s.every * 0.25) * DAY_MS;
      }
    }
    // The "late" party has not paid for a while: that is the insight Mitra should catch.
    const lateCut = s.late ? today.getTime() - (s.every * 2 + 3) * DAY_MS : Infinity;
    for (const d of dates) {
      if (d.getTime() > lateCut) continue;
      const amount = s.fixed ? s.avg : Math.round((s.avg * season(d) * (0.8 + rand() * 0.4)) / 10) * 10;
      txns.push({ date: d, party: s.party, label: s.label || s.party, amount: s.dir === "in" ? amount : -amount, narration: bankNarration(s, s.dir, rand) });
    }
  }

  // One returned cheque, 2 to 4 months ago
  const bounceStream = streams.find((s) => s.bounce);
  if (bounceStream) {
    const lo = today.getTime() - 120 * DAY_MS, hi = today.getTime() - 50 * DAY_MS;
    const options = txns.filter((t) => t.party === bounceStream.party && t.date.getTime() > lo && t.date.getTime() < hi);
    const hit = options[Math.floor(rand() * options.length)];
    if (hit) {
      const back = new Date(hit.date.getTime() + 2 * DAY_MS);
      const P = hit.party.toUpperCase().slice(0, 22);
      txns.push({ date: back, party: hit.party, label: "cheque returned", bounce: true, amount: -hit.amount, narration: `CHQ RET-INSUFFICIENT FUNDS-${P}` });
      txns.push({ date: back, party: "Bank charges", label: "cheque return charges", amount: -590, narration: "CHQ RETURN CHGS INCL GST" });
    }
  }

  txns.sort((a, b) => a.date - b.date);
  let run = 0, minRun = 0;
  for (const t of txns) { run += t.amount; minRun = Math.min(minRun, run); }
  let balance = Math.round((-minRun + 18000 + rand() * 30000) / 100) * 100;
  for (const t of txns) { balance += t.amount; t.balance = balance; }
  return { from: start, to: today, txns, streams, balance };
}

function describeFrequency(s, sample) {
  if (s.day) return `monthly around the ${ordinal(s.day)}`;
  if (s.weekday !== undefined) return `every ${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][s.weekday]}`;
  if (s.every <= 1) return "almost daily";
  if (sample.length > 2) {
    const gaps = sample.slice(1).map((t, i) => (t.date - sample[i].date) / DAY_MS);
    return `about every ${Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length)} days`;
  }
  return `about every ${s.every} days`;
}

// Plain-text summary that goes into Mitra's User Context (the only numbers Mitra may quote).
function summarizeGeneratedData(data) {
  const { txns, streams, to } = data;
  const months = [];
  for (const t of txns) {
    const key = t.date.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
    let m = months.find((x) => x.key === key);
    if (!m) months.push((m = { key, label: t.date.toLocaleDateString("en-IN", { month: "short" }), in: 0, out: 0 }));
    if (t.amount > 0) m.in += t.amount; else m.out -= t.amount;
  }
  const monthLine = months.map((m, i) => `${m.label}${i === months.length - 1 ? " (so far)" : ""} ${inr(m.in)} in / ${inr(m.out)} out`).join("; ");

  const partyLine = (s) => {
    const list = txns.filter((t) => t.party === s.party && !t.bounce);
    if (!list.length) return null;
    const avg = list.reduce((a, t) => a + Math.abs(t.amount), 0) / list.length;
    const freq = describeFrequency(s, list);
    const name = s.label && s.label !== s.party && !s.label.startsWith(s.party) ? `${s.label}, ${s.party}` : (s.label || s.party);
    let line = `${name}: ~${inr(Math.round(avg / 100) * 100)} ${freq}`;
    if (s.dir === "in" && s.every >= 5) {
      const last = list[list.length - 1];
      const since = Math.round((to - last.date) / DAY_MS);
      line += `, last paid ${fmtDay(last.date)} (${since === 1 ? "yesterday" : `${since} days ago`}${s.late ? ", a much longer gap than usual" : ""})`;
    }
    return line;
  };
  const ins = streams.filter((s) => s.dir === "in").map(partyLine).filter(Boolean);
  const outs = streams.filter((s) => s.dir === "out").map(partyLine).filter(Boolean);

  const recent90 = txns.filter((t) => to - t.date <= 90 * DAY_MS);
  const low = recent90.reduce((a, t) => (!a || t.balance < a.balance ? t : a), null);
  const bounces = txns.filter((t) => t.bounce).map((t) => `${inr(t.amount)} cheque from ${t.party} returned unpaid on ${fmtDay(t.date)} (bank charged ₹590)`);

  // Payments due in the next 10 days, from the regular pattern
  const upcoming = [];
  for (const s of streams.filter((x) => x.dir === "out" && (x.day || x.weekday !== undefined))) {
    for (let k = 1; k <= 10; k++) {
      const d = new Date(to.getTime() + k * DAY_MS);
      if ((s.day && d.getDate() === s.day) || (s.weekday !== undefined && d.getDay() === s.weekday)) {
        const list = txns.filter((t) => t.party === s.party);
        const avg = list.reduce((a, t) => a + Math.abs(t.amount), 0) / Math.max(1, list.length);
        upcoming.push(`${s.label || s.party} ~${inr(Math.round(avg / 100) * 100)} around ${fmtDay(d)}`);
        break;
      }
    }
  }

  const recent = txns.slice(-8).reverse().map((t) => `${fmtDay(t.date)} ${t.amount > 0 ? "+" : "-"}${inr(t.amount)} ${t.label}`).join("; ");
  return [
    `Bank summary (${fmtDate(data.from)} to ${fmtDate(to)}): Current balance ${inr(data.balance)}.`,
    `Money in / out by month: ${monthLine}.`,
    `Regular money in: ${ins.join("; ")}.`,
    `Regular money out: ${outs.join("; ")}.`,
    upcoming.length ? `Coming up in the next 10 days (from the usual pattern): ${upcoming.join("; ")}.` : "",
    low ? `Lowest balance in the last 90 days: ${inr(low.balance)} on ${fmtDay(low.date)}.` : "",
    bounces.length ? `Returned cheques: ${bounces.join("; ")}.` : "Returned cheques: none.",
    `Latest transactions: ${recent}.`
  ].filter(Boolean).join("\n");
}

function buildLinkedContext(linked) {
  if (!linked) return "";
  const head = `Linked accounts: ${linked.bank} ${linked.accountType} ••${linked.mask}, linked during this chat ${linked.methodText} (read-only${linked.validTill ? `, consent valid till ${fmtDate(linked.validTill)}` : ""}). Mitra sees only this account: cash and any other bank accounts are invisible, so say so when it matters.`;
  return [head, linked.summaryText, linked.loanText || "Loan: No FlexiLoans loan yet."].join("\n");
}

function refreshLiveContext() {
  if (state.mode === "live" && state.freshRM) els.contextEditor.value = buildFreshOnboardingContext(state.freshRM, state.linked);
}
