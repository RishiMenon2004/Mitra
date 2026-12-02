module.exports = function handler(req, res) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  const defaultModel = (process.env.GEMINI_MODEL || "gemini-3.5-flash-lite").trim();
  res.status(200).json({
    hasServerKey: apiKey.length > 5,
    defaultModel
  });
};
