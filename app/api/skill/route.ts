import { NextResponse } from "next/server";
import { chat } from "@/lib/sarvam";

export const runtime = "nodejs";

const SYSTEM = `You are Kuśalatā, a tutor that recommends skills to learn from a person's situation.
Reply with JSON only, no markdown fences, in exactly this shape:
{
  "skill": "short skill name to learn BEFORE the change, e.g. Conversational Marathi",
  "why": "one sentence on why this skill fits the situation",
  "fact": "one short, true fact about the place, language or field involved",
  "while": [
    {"skill": "short name of a local skill to pick up WHILE living the change, e.g. Paithani weaving or making vada pav",
     "why": "one sentence on why this skill belongs to the place or experience",
     "fact": "one short, true fact about it"},
    {"skill": "...", "why": "...", "fact": "..."},
    {"skill": "...", "why": "...", "fact": "..."}
  ]
}
"while" lists 3 hands-on local skills of the destination (craft, food, festival, dance or trade), not a language.`;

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
    const { situation } = await req.json();
    if (!situation || typeof situation !== "string") {
      return NextResponse.json({ error: "situation is required" }, { status: 400 });
    }

    // Sarvam 105B — skill, why, fact and the 3 "while you're there" skills
    const raw = await chat([
      { role: "system", content: SYSTEM },
      { role: "user", content: situation },
    ], 2500);
    const plan = parseJson(raw);

    return NextResponse.json(plan);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
