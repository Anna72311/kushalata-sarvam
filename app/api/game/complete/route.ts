import { NextResponse } from "next/server";
import { chat, textToSpeech } from "@/lib/sarvam";

export const runtime = "nodejs";

const LANG_NAMES: Record<string, string> = {
  "mr-IN": "Marathi",
  "ta-IN": "Tamil",
  "hi-IN": "Hindi",
  "bn-IN": "Bengali",
  "te-IN": "Telugu",
  "kn-IN": "Kannada",
  "ml-IN": "Malayalam",
  "gu-IN": "Gujarati",
  "pa-IN": "Punjabi",
  "od-IN": "Odia",
};

function parseJson(text: string) {
  const cleaned = text.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  return JSON.parse(start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned);
}

export async function POST(req: Request) {
  try {
    const { language = "mr-IN" } = await req.json();
    const langName = LANG_NAMES[language] ?? "Marathi";

    const SYSTEM = `You are Kuśalatā, a ${langName} tutor. Write one short everyday sentence in ${langName} (native script) with exactly one word replaced by ___ .
Reply with JSON only, no markdown fences, in exactly this shape:
{"sentence": "the ${langName} sentence with ___ for the missing word", "answer": "the missing word in ${langName} script", "english": "the English meaning of the whole sentence"}`;

    // 105B — writes the sentence
    const raw = await chat(
      [
        { role: "system", content: SYSTEM },
        { role: "user", content: "Give me a beginner sentence." },
      ],
      500,
    );
    const q = parseJson(raw);
    if (!q.sentence || !q.answer) throw new Error("Model returned no sentence");

    // Bulbul — reads the sentence with the blank as a pause
    const audio = await textToSpeech(String(q.sentence).replace(/_{2,}/g, "…"), language);

    return NextResponse.json({
      sentence: q.sentence,
      answer: q.answer,
      english: q.english ?? "",
      audio,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
