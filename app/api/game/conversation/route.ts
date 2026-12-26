import { NextResponse } from "next/server";
import { chat, textToSpeech, type ChatMessage } from "@/lib/sarvam";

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

export async function POST(req: Request) {
  try {
    const { language = "mr-IN", history = [] } = await req.json();
    const langName = LANG_NAMES[language] ?? "Marathi";

    const system: ChatMessage = {
      role: "system",
      content: `You are a friendly ${langName} conversation partner for a beginner's 2-minute speaking practice. Reply only in ${langName} (native script), in 1-2 short simple sentences, and end with an easy question. Never use English.`,
    };

    const messages: ChatMessage[] = [system, ...(Array.isArray(history) ? history : [])];

    // Sarvam 105B Conversations — the partner's reply
    const reply = await chat(messages, 300, "sarvam-105b-conversations");

    // Bulbul — speak the reply
    const audio = await textToSpeech(reply, language);

    return NextResponse.json({ reply, audio });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
