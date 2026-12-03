#!/usr/bin/env node
/**
 * Local dev server for Mitra Demo.
 * - Reads GEMINI_API_KEY from .env (reloaded automatically if you edit .env)
 * - Serves index.html at http://localhost:3000
 * - Proxies /api/models and /api/generate so the API key stays server-side
 */

const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

const ROOT = __dirname;
const ENV_PATH = path.join(ROOT, ".env");

// Zero-dependency SSE hot-reload clients
const reloadClients = new Set();
let reloadDebounce = null;

function broadcastReload() {
  clearTimeout(reloadDebounce);
  reloadDebounce = setTimeout(() => {
    for (const res of reloadClients) {
      try {
        res.write("data: reload\n\n");
      } catch {
        reloadClients.delete(res);
      }
    }
  }, 150);
}

for (const file of ["index.html", "mitra-system-prompt.md", "css", "js"]) {
  const fullPath = path.join(ROOT, file);
  if (fs.existsSync(fullPath)) {
    fs.watch(fullPath, { persistent: false }, () => broadcastReload());
  }
}

function readEnvFile() {
  const env = {};
  if (!fs.existsSync(ENV_PATH)) return env;
  const raw = fs.readFileSync(ENV_PATH, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    env[key] = val;
  }
  return env;
}

function getConfig() {
  const fileEnv = readEnvFile();
  return {
    apiKey: (fileEnv.GEMINI_API_KEY || process.env.GEMINI_API_KEY || "").trim(),
    defaultModel: (fileEnv.GEMINI_MODEL || process.env.GEMINI_MODEL || "gemini-3.5-flash").trim(),
    port: parseInt(fileEnv.PORT || process.env.PORT || "3000", 10)
  };
}

function sendJson(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 15 * 1024 * 1024) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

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

const BLOCKED_DOMAINS = /(youtube\.com|youtu\.be|instagram\.com|facebook\.com|fb\.com|twitter\.com|x\.com|reddit\.com|quora\.com|pinterest\.com|tiktok\.com|snapchat\.com|linkedin\.com|brainly|doubtnut|toppr|spotify|gaana|jiosaavn)/i;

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

async function runPublicSearch(rawQuery, cfg) {
  const query = await normalizeSearchQuery(rawQuery, cfg.apiKey, "gemini-3.5-flash-lite"); // quick rewrite: Lite is fastest
  if (!query) return [];
  const res = await fetch(
    "https://html.duckduckgo.com/html/?q=" + encodeURIComponent(query + " India"),
    {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" }
    }
  );
  if (!res.ok) return [];
  const html = await res.text();

  const anchors = [...html.matchAll(/class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
  const snippets = [...html.matchAll(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g)];

  const items = [];
  const seen = new Set();
  for (let i = 0; i < Math.min(anchors.length, 12); i++) {
    const uri = unwrapDdgUrl(anchors[i][1]);
    if (!uri || !/^https?:\/\//i.test(uri) || seen.has(uri)) continue;
    seen.add(uri);
    const cred = scoreSourceCredibility(uri);
    // Strict Step-1 Credibility Gate: reject blocked social/entertainment sites
    if (cred.score < 2) continue;
    const title = decodeHtmlEntities(anchors[i][2].replace(/<[^>]+>/g, "").trim());
    const snippet = snippets[i] ? decodeHtmlEntities(snippets[i][1].replace(/<[^>]+>/g, "").trim()) : "";
    items.push({ uri, title, snippet, ...cred });
  }

  items.sort((a, b) => b.score - a.score);
  return items.slice(0, 4);
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = urlObj.pathname;

  try {
    // 0. SSE endpoint for live hot reload during local development
    if (req.method === "GET" && pathname === "/api/reload") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive"
      });
      res.write(": connected\n\n");
      reloadClients.add(res);
      req.on("close", () => reloadClients.delete(res));
      return;
    }

    // 1. Config check (never exposes the raw API key)
    if (req.method === "GET" && pathname === "/api/config") {
      const cfg = getConfig();
      return sendJson(res, 200, {
        hasServerKey: cfg.apiKey.length > 5,
        defaultModel: cfg.defaultModel
      });
    }

    // 2. Public data search + credibility scoring (Step 1 of Mitra's 3-step check)
    if (req.method === "POST" && pathname === "/api/search") {
      const rawBody = await readBody(req);
      const parsed = JSON.parse(rawBody || "{}");
      const query = String(parsed.query || "").trim();
      if (!query) return sendJson(res, 200, { results: [] });
      const results = await runPublicSearch(query, getConfig());
      return sendJson(res, 200, { results });
    }

    // 3. Proxy GET /api/models -> Google AI Studio
    if (req.method === "GET" && pathname === "/api/models") {
      const cfg = getConfig();
      if (!cfg.apiKey) {
        return sendJson(res, 400, { error: { message: "GEMINI_API_KEY is empty in .env" } });
      }
      const upstream = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(cfg.apiKey)}&pageSize=100`
      );
      const text = await upstream.text();
      res.writeHead(upstream.status, { "Content-Type": "application/json; charset=utf-8" });
      return res.end(text);
    }

    // 3. Proxy POST /api/generate -> Google AI Studio
    if (req.method === "POST" && pathname === "/api/generate") {
      const cfg = getConfig();
      if (!cfg.apiKey) {
        return sendJson(res, 400, { error: { message: "GEMINI_API_KEY is empty in .env" } });
      }
      const rawBody = await readBody(req);
      const parsed = JSON.parse(rawBody || "{}");
      const model = (parsed.model || cfg.defaultModel || "gemini-3.5-flash").trim();
      const body = parsed.body || {};

      const upstream = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        }
      );
      const text = await upstream.text();
      res.writeHead(upstream.status, { "Content-Type": "application/json; charset=utf-8" });
      return res.end(text);
    }

    // 5. Serve index.html and local static assets (favicon.ico, mitra-whatsapp-profile.png, etc.)
    if (req.method === "GET" && (pathname === "/" || pathname === "/index.html")) {
      const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(html);
    }

    if (req.method === "GET") {
      // Root assets (favicon, profile picture) plus the css/ and js/ folders, nothing else
      const sub = pathname.match(/^\/(css|js)\/([\w.-]+)$/);
      const safeName = sub ? path.join(sub[1], sub[2]) : path.basename(pathname);
      const ext = path.extname(safeName).toLowerCase();
      const mimeTypes = {
        ".ico": "image/x-icon",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".svg": "image/svg+xml",
        ".webp": "image/webp",
        ".css": "text/css; charset=utf-8",
        ".js": "text/javascript; charset=utf-8"
      };
      if (mimeTypes[ext] && (sub || ![".css", ".js"].includes(ext))) {
        const assetPath = path.join(ROOT, safeName);
        if (fs.existsSync(assetPath)) {
          res.writeHead(200, { "Content-Type": mimeTypes[ext], "Cache-Control": "no-cache" });
          return res.end(fs.readFileSync(assetPath));
        }
      }
    }

    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
  } catch (err) {
    sendJson(res, 500, { error: { message: err.message || "Server error" } });
  }
});

function getLanIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === "IPv4" && !net.internal) return net.address;
    }
  }
  return null;
}

const { port, apiKey } = getConfig();
server.listen(port, "0.0.0.0", () => {
  const lanIp = getLanIp();
  console.log(`\n  Mitra Demo running at:`);
  console.log(`    Local:   http://localhost:${port}`);
  if (lanIp) console.log(`    Phone:   http://${lanIp}:${port}  (same Wi-Fi)`);
  console.log(`  .env API key: ${apiKey ? "Loaded ✓" : "Not set yet — paste GEMINI_API_KEY into .env"}\n`);
});
