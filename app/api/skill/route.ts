import { NextResponse } from "next/server";
import { chat, translate, textToSpeech } from "@/lib/sarvam";

export const runtime = "nodejs";

const SYSTEM = `You are Kuśalatā, a tutor that recommends skills to learn from a person's situation.
Reply with JSON only, no markdown fences, in exactly this shape:
{
  "skill": "short skill name to learn BEFORE the change, e.g. Conversational Marathi",
  "why": "one sentence on why this skill fits the situation",
  "fact": "one short, true fact about the place, language or field involved",
  "lesson": "a 3-sentence first lesson in simple English: one greeting, one phrase, one tip",
  "while": [{
    "skill": "short name of a local skill to pick up WHILE living the change, e.g. Paithani weaving or making vada pav",
    "why": "one sentence on why this skill belongs to the place or experience",
    "fact": "one short, true fact about it"
    },{
    "skill": "short name of a local skill to pick up WHILE living the change, e.g. Paithani weaving or making vada pav",
    "why": "one sentence on why this skill belongs to the place or experience",
    "fact": "one short, true fact about it"
    },{
    "skill": "short name of a local skill to pick up WHILE living the change, e.g. Paithani weaving or making vada pav",
    "why": "one sentence on why this skill belongs to the place or experience",
    "fact": "one short, true fact about it"
    },
    ],
"while" lists 3 hands-on local skills of the destination (craft, food, festival, dance or trade), not a language.`;

const FALLBACK_DAYS = [
  { title: "Greetings and introductions", summary: "Say hello, introduce yourself, and ask a neighbour's name." },
  { title: "Getting around", summary: "Ask for directions and understand a simple reply." },
  { title: "Food and shopping", summary: "Order a dish and ask the price." },
  { title: "People and small talk", summary: "Talk about your family and your work in one sentence." },
  { title: "A full conversation", summary: "Put the phrases together in a short exchange." },
];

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

    // 1) Sarvam 105B — pick the skill, the lesson and the 5-day plan
    const raw = await chat([
      { role: "system", content: SYSTEM },
      { role: "user", content: situation },
    ], 2500);
    const plan = parseJson(raw);

    // 2) Sarvam-Translate — put the lesson in the learner's language
    const lessonInYourLanguage = await translate(plan.lesson, "en-IN", language, "sarvam-translate:v1");

    // 3) Bulbul — narrate it
    const audio = await textToSpeech(lessonInYourLanguage, language);

    const days =
      Array.isArray(plan.days) && plan.days.length >= 5 ? plan.days.slice(0, 5) : FALLBACK_DAYS;

    return NextResponse.json({ ...plan, days, lessonInYourLanguage, audio });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
