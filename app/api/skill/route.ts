import { NextResponse } from "next/server";
import { chat, translate, textToSpeech } from "@/lib/sarvam";

export const runtime = "nodejs";

const SYSTEM = `You are Kuśalatā, a tutor that recommends one skill to learn from a person's situation.
Reply with JSON only, no markdown fences, in exactly this shape:
{
  "skill": "short skill name, e.g. Conversational Marathi",
  "why": "one sentence on why this skill fits the situation",
  "fact": "one short, true fact about the place, language or field involved",
  "lesson": "a 3-sentence first lesson in simple English: one greeting, one phrase, one tip"
}`;

function parseJson(text: string) {
  const cleaned = text.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  if (!cleaned) throw new Error("Model returned an empty response");
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  const candidate = start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned;
  try {
    return JSON.parse(candidate);
  } catch {
    throw new Error(`Model reply was not valid JSON (len ${cleaned.length}): ${cleaned.slice(0, 200)}`);
  }
}

export async function POST(req: Request) {
  try {
    const { situation, language = "hi-IN" } = await req.json();
    if (!situation || typeof situation !== "string") {
      return NextResponse.json({ error: "situation is required" }, { status: 400 });
    }

    // 1) Sarvam 105B — pick the skill and write the lesson
    const raw = await chat([
      { role: "system", content: SYSTEM },
      { role: "user", content: situation },
    ],2000);
    const plan = parseJson(raw);

    // 2) Sarvam-Translate — put the lesson in the learner's language
    const lessonInYourLanguage = await translate(plan.lesson, "en-IN", language, "sarvam-translate:v1");

    // 3) Bulbul — narrate it
    const audio = await textToSpeech(lessonInYourLanguage, language);

    return NextResponse.json({ ...plan, lessonInYourLanguage, audio });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
