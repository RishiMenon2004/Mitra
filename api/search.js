const BLOCKED_DOMAINS = /(youtube\.com|youtu\.be|instagram\.com|facebook\.com|fb\.com|twitter\.com|x\.com|reddit\.com|quora\.com|pinterest\.com|tiktok\.com|snapchat\.com|linkedin\.com|brainly|doubtnut|toppr|spotify|gaana|jiosaavn)/i;

function decodeHtmlEntities(str) {
  return String(str || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

function unwrapDdgUrl(rawHref) {
  const decoded = decodeHtmlEntities(rawHref);
  try {
    const u = new URL(decoded.startsWith("//") ? "https:" + decoded : decoded);
    const uddg = u.searchParams.get("uddg");
    return uddg ? decodeURIComponent(uddg) : u.toString();
  } catch {
    return decoded;
  }
}

function scoreSourceCredibility(urlStr) {
  let host = "";
  try {
    host = new URL(urlStr).hostname.toLowerCase();
  } catch {
    return { score: 0, tier: "Blocked", domain: "" };
  }
  const cleanHost = host.replace(/^www\./, "");
  if (BLOCKED_DOMAINS.test(cleanHost)) {
    return { score: 0, tier: "Blocked", domain: cleanHost };
  }
  if (/\.(gov\.in|nic\.in)$/i.test(cleanHost) || /(agmarknet|enam|rbi\.org\.in|gst\.gov|myscheme|udyam|iocl|bharatpetroleum|hindustanpetroleum|msme\.gov)/i.test(cleanHost)) {
    return { score: 3, tier: "Official Gov/Inst.", domain: cleanHost };
  }
  if (/(indiamart|tradeindia|exportersindia|commodityonline|napanta|kisandeals|goodreturns|cleartax|porter\.in|truckguru|trucksuvidha|blackbuck|economictimes|livemint|moneycontrol|business-standard|financialexpress|ndtv|timesofindia|thehindu|pib\.gov)/i.test(cleanHost)) {
    return { score: 2, tier: "Verified Trade/News", domain: cleanHost };
  }
  return { score: 1, tier: "General Web", domain: cleanHost };
}

async function normalizeSearchQuery(rawQuery, apiKey, model) {
  if (!apiKey) return null;
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model || "gemini-3.5-flash-lite")}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            role: "user",
            parts: [{
              text: `Decide if this user message needs external PUBLIC web data (such as commodity/mandi prices, diesel/petrol prices, intercity freight/transport rates, GST filing rules/deadlines, or Indian government MSME schemes).
If the message is ONLY about their own bank balance, their own FlexiLoans loan/EMI/repayment/eligibility, or casual chat, reply with exactly: NONE
Otherwise, return ONLY a clean 4 to 8 word English search query (no quotes, no explanation).

Message: "${rawQuery}"`
            }]
          }],
          generationConfig: { temperature: 0.0, maxOutputTokens: 32 }
        })
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const cleaned = (data?.candidates?.[0]?.content?.parts?.[0]?.text || "").trim().replace(/^["']|["']$/g, "");
    if (!cleaned || /^NONE$/i.test(cleaned)) return null;
    return cleaned.length >= 4 && cleaned.length <= 100 ? cleaned : null;
  } catch {
    return null;
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: { message: "Method not allowed" } });
  }
  try {
    const parsed = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const rawQuery = String(parsed.query || "").trim();
    if (!rawQuery) return res.status(200).json({ results: [] });

    const apiKey = (process.env.GEMINI_API_KEY || "").trim();
    const model = "gemini-3.5-flash-lite"; // quick query rewrite: Lite is fastest
    const query = await normalizeSearchQuery(rawQuery, apiKey, model);
    if (!query) return res.status(200).json({ results: [] });

    const upstream = await fetch(
      "https://html.duckduckgo.com/html/?q=" + encodeURIComponent(query + " India"),
      {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" }
      }
    );
    if (!upstream.ok) return res.status(200).json({ results: [] });
    const html = await upstream.text();

    const anchors = [...html.matchAll(/class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
    const snippets = [...html.matchAll(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g)];

    const items = [];
    const seen = new Set();
    for (let i = 0; i < Math.min(anchors.length, 12); i++) {
      const uri = unwrapDdgUrl(anchors[i][1]);
      if (!uri || !/^https?:\/\//i.test(uri) || seen.has(uri)) continue;
      seen.add(uri);
      const cred = scoreSourceCredibility(uri);
      if (cred.score < 2) continue;
      const title = decodeHtmlEntities(anchors[i][2].replace(/<[^>]+>/g, "").trim());
      const snippet = snippets[i] ? decodeHtmlEntities(snippets[i][1].replace(/<[^>]+>/g, "").trim()) : "";
      items.push({ uri, title, snippet, ...cred });
    }

    items.sort((a, b) => b.score - a.score);
    return res.status(200).json({ results: items.slice(0, 4) });
  } catch {
    return res.status(200).json({ results: [] });
  }
};
