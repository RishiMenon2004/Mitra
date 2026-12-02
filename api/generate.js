module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: { message: "Method not allowed" } });
  }
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return res.status(400).json({ error: { message: "GEMINI_API_KEY is not set in Vercel Environment Variables." } });
  }
  try {
    const parsed = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const model = (parsed.model || process.env.GEMINI_MODEL || "gemini-3.5-flash-lite").trim();
    const body = parsed.body || {};

    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      }
    );
    const text = await upstream.text();
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.status(upstream.status).send(text);
  } catch (err) {
    return res.status(500).json({ error: { message: err.message || "Generation failed" } });
  }
};
