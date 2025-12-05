import express from "express";
import fetch from "node-fetch";
import cors from "cors";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());
app.use(bodyParser.json());

// ----------------------------
//  GEMINI CHATBOT INITIALIZE
// ----------------------------
if (!process.env.GEMINI_API_KEY) {
  console.error("❌ GEMINI_API_KEY missing in .env");
  process.exit(1);
}

const genAI = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// ----------------------------
//  🟦 CHATBOT API (Gemini)
// ----------------------------
app.post("/chat", async (req, res) => {
  try {
    const message = (req.body.message || "").toString().trim();

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const response = await genAI.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [
        {
          role: "user",
          parts: [{ text: message }],
        },
      ],
    });

    const candidate = response?.candidates?.[0];
    let reply = "";

    if (candidate && Array.isArray(candidate.content?.parts)) {
      reply = candidate.content.parts.map((p) => p.text || "").join("\n");
    }

    res.json({ reply });
  } catch (error) {
    console.error("Chatbot Error:", error);
    res.status(500).json({ error: "Chatbot failed" });
  }
});

// ----------------------------
//  🟩 POLLINATIONS IMAGE API
// ----------------------------
// Example:  http://localhost:5000/generate?prompt=tiger
app.get("/generate", async (req, res) => {
  try {
    const prompt = req.query.prompt;

    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`;
    console.log("Generating Pollinations image from:", url);

    const response = await fetch(url);

    // Pollinations returns a binary stream
    const buffer = await response.arrayBuffer();

    res.setHeader("Content-Type", "image/jpeg");
    res.send(Buffer.from(buffer));
  } catch (error) {
    res.status(500).json({
      error: "Image generation failed",
      details: error.message,
    });
  }
});

// ----------------------------
//  START SERVER
// ----------------------------
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
