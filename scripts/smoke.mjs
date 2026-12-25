// Quick check that your Sarvam key works — no Next.js needed.
// Usage: SARVAM_API_KEY=... node scripts/smoke.mjs
// (or put SARVAM_API_KEY in .env.local and run: node --env-file=.env.local scripts/smoke.mjs)

const KEY = process.env.SARVAM_API_KEY;
const BASE = "https://api.sarvam.ai";

if (!KEY) {
  console.error("Set SARVAM_API_KEY first.");
  process.exit(1);
}

const headers = { "api-subscription-key": KEY, "Content-Type": "application/json" };

// 1) Sarvam 105B
const chatRes = await fetch(`${BASE}/v2/chat/completions`, {
  method: "POST",
  headers,
  body: JSON.stringify({
    model: "sarvam-105b",
    messages: [{ role: "user", content: "Reply with exactly: Kuśalatā is ready." }],
    max_tokens: 50,
  }),
});
const chatData = await chatRes.json();
console.log("1. Sarvam 105B:", chatData.choices?.[0]?.message?.content ?? chatData);

// 2) Sarvam-Translate
const trRes = await fetch(`${BASE}/translate`, {
  method: "POST",
  headers,
  body: JSON.stringify({
    input: "Good morning, how are you?",
    source_language_code: "en-IN",
    target_language_code: "mr-IN",
    model: "sarvam-translate:v1",
  }),
});
const trData = await trRes.json();
console.log("2. Sarvam-Translate:", trData.translated_text ?? trData);

// 3) Bulbul (text to speech)
const ttsRes = await fetch(`${BASE}/text-to-speech`, {
  method: "POST",
  headers,
  body: JSON.stringify({
    text: trData.translated_text ?? "Good morning",
    language_code: "mr-IN",
    model: "bulbul:v4-flash",
  }),
});
const ttsData = await ttsRes.json();
console.log("3. Bulbul:", ttsData.audios?.[0] ? `audio ok (${ttsData.audios[0].length} base64 chars)` : ttsData);
