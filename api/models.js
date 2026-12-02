module.exports = async function handler(req, res) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return res.status(400).json({ error: { message: "GEMINI_API_KEY is not set in Vercel Environment Variables." } });
  }
  try {
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}&pageSize=100`
    );
    const text = await upstream.text();
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.status(upstream.status).send(text);
  } catch (err) {
    return res.status(500).json({ error: { message: err.message || "Failed to fetch models" } });
  }
};
