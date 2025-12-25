import axios from "axios";
import * as cheerio from "cheerio";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();

/* =========================
   Gemini Setup
========================= */

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const model = genAI.getGenerativeModel({
  model: "gemini-2.0-flash" // SAFE free-tier model
});

/* =========================
   Utils
========================= */

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/* =========================
   Scrape Article
========================= */

async function scrapeArticle(url) {
  console.log("🔍 Scraping:", url);

  const res = await axios.get(url, {
    timeout: 15000,
    headers: {
      "User-Agent": "Mozilla/5.0"
    }
  });

  const $ = cheerio.load(res.data);

  // Remove junk
  $("script, style, nav, footer, header, noscript").remove();

  const text = $("body").text().replace(/\s+/g, " ").trim();

  // VERY IMPORTANT — keep content small
  return text.slice(0, 1500);
}

/* =========================
   Rewrite with Gemini
========================= */

async function rewriteWithGemini(content, retries = 3) {
  try {
    console.log("✍️ Rewriting with Gemini...");

    const prompt = `
Rewrite the following article in simple, original language.
Do not copy sentences.
Keep it short and clear.

Article:
${content}
`;

    const result = await model.generateContent(prompt);
    return result.response.text();

  } catch (err) {
    if (err.message?.includes("429") && retries > 0) {
      console.log("⏳ Rate limit hit. Retrying in 20 seconds...");
      await sleep(20000);
      return rewriteWithGemini(content, retries - 1);
    }
    throw err;
  }
}

/* =========================
   Main Pipeline
========================= */

async function runPipeline() {
  try {
    console.log("🚀 Starting Gemini Pipeline...");

    const url =
      "https://en.wikipedia.org/wiki/Artificial_intelligence";

    const article = await scrapeArticle(url);

    if (!article || article.length < 200) {
      throw new Error("Invalid or empty article content");
    }

    const rewritten = await rewriteWithGemini(article);

    console.log("\n✅ FINAL OUTPUT:\n");
    console.log(rewritten);

  } catch (err) {
    console.error("❌ Pipeline failed:", err.message);
  }
}

/* =========================
   Run
========================= */

runPipeline();
