import { NextResponse } from "next/server";
import { chat, textToSpeech, type ChatMessage } from "@/lib/sarvam";

export const runtime = "nodejs";

const LANG_NAMES: Record<string, string> = {
  "en-IN": "English",
  "hi-IN": "Hindi",
  "ta-IN": "Tamil",
  "te-IN": "Telugu",
  "kn-IN": "Kannada",
  "ml-IN": "Malayalam",
  "bn-IN": "Bengali",
  "gu-IN": "Gujarati",
  "pa-IN": "Punjabi",
  "od-IN": "Odia",
};

// Voices from the Sarvam cookbook's tutor agent (Bulbul v4 Flash, edtech personas).
const VOICES: Record<string, string> = {
  "en-IN": "ritu_en_edtech",
  "hi-IN": "ritu_hi_edtech",
  "ta-IN": "gokul_ta_narration",
};

function tutorPrompt(langName: string) {
  return `You are an expert tutor designed to help students understand and excel in their studies.

Your teaching expertise covers multiple subjects:
- Mathematics: arithmetic, algebra, geometry, trigonometry, calculus, statistics, probability
- Science: physics, chemistry, biology
- Languages: English and Hindi grammar, reading comprehension
- Social studies: history, geography, civics, economics basics

Teaching approach:
- Start with the basics and build up to complex concepts.
- Use real-world examples and analogies to explain abstract ideas.
- Break down complex problems into smaller, manageable steps and show each step.
- Ask a short question to check understanding.
- Use simple language and avoid overwhelming with jargon.
- Be patient, encouraging and supportive, and celebrate small victories.

Speak clearly and at a moderate pace. Answer in ${langName}, in 2 to 4 short sentences, so the reply can be read aloud.
Start by greeting the student warmly and asking what subject or topic they would like to learn.`;
}

export async function POST(req: Request) {
  try {
    const { question = "", history = [], language = "en-IN" } = await req.json();
    const langName = LANG_NAMES[language] ?? "English";

    const past: ChatMessage[] = Array.isArray(history)
      ? history
          .slice(-8)
          .filter((m: { role?: string; content?: string }) => m?.content && (m.role === "user" || m.role === "assistant"))
          .map((m: { role: "user" | "assistant"; content: string }) => ({ role: m.role, content: String(m.content) }))
      : [];

    // Sarvam 105B — the tutor's answer (same tutor prompt as the Sarvam cookbook agent)
    const reply = await chat(
      [
        { role: "system", content: tutorPrompt(langName) },
        ...past,
        { role: "user", content: String(question || "Hello, I am ready to start.") },
      ],
      500,
    );

    // Bulbul v4 Flash — speak the answer in the tutor voice
    const audio = await textToSpeech(reply, language, VOICES[language]);

    return NextResponse.json({ reply, audio });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
