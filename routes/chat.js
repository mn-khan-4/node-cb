const express = require("express");
const fetch = require("node-fetch");
const router = express.Router();

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/chat
// Body: { messages: [{role, content}, ...] }
// Returns: { reply: string }
// ─────────────────────────────────────────────────────────────────────────────
router.post("/chat", async (req, res) => {
  try {
    const { messages } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "messages array is required" });
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey || apiKey === "your_openrouter_api_key_here") {
      return res.status(500).json({ error: "OpenRouter API key not configured" });
    }

    // ── SYSTEM PROMPT ──────────────────────────────────────────────────────
    // To change the bot's behaviour, edit SYSTEM_PROMPT in your .env file.
    // You can also hardcode it here if you prefer:
    //   const systemPrompt = "You are a helpful assistant for...";
    // ──────────────────────────────────────────────────────────────────────
    const systemPrompt = process.env.SYSTEM_PROMPT || "You are a helpful assistant.";

    const payload = {
      model: process.env.OPENROUTER_MODEL || "mistralai/mistral-7b-instruct:free",
      messages: [
        { role: "system", content: systemPrompt },
        ...messages,
      ],
      max_tokens: 512,
      temperature: 0.7,
    };

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.SITE_URL || "http://localhost:5000",
        "X-Title": process.env.SITE_NAME || "Chatbot",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error("OpenRouter error:", err);
      return res.status(502).json({ error: "Upstream API error", detail: err });
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content?.trim() || "Sorry, I could not generate a response.";

    return res.json({ reply });
  } catch (err) {
    console.error("Chat error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
