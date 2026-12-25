import { NextResponse } from "next/server";
import { chat, translate, textToSpeech } from "@/lib/sarvam";

export const runtime = "nodejs";

const SYSTEM = `You write a 4-line chant that helps a learner remember the first lesson of a skill.
Reply with JSON only, no markdown fences, in exactly this shape:
{"lines": ["line 1", "line 2", "line 3", "line 4"]}
Rules: each line is at most 8 words; lines 1-2 rhyme with each other and lines 3-4 rhyme with each other (AABB); simple English; no emoji.`;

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
    const { skill, language = "hi-IN" } = await req.json();
    if (!skill || typeof skill !== "string") {
      return NextResponse.json({ error: "skill is required" }, { status: 400 });
    }

    const raw = await chat(
      [
        { role: "system", content: SYSTEM },
        { role: "user", content: `Skill: ${skill}` },
      ],
      800,
    );
    const chant = parseJson(raw);
    const lines: string[] = Array.isArray(chant.lines)
      ? chant.lines.map((l: unknown) => String(l)).slice(0, 4)
      : [];
    if (!lines.length) throw new Error("Model returned no chant lines");

    const linesInYourLanguage = await translate(
      lines.join("\n"),
      "en-IN",
      language,
      "sarvam-translate:v1",
    );
    const audio = await textToSpeech(linesInYourLanguage, language);

    return NextResponse.json({ lines, linesInYourLanguage, audio });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
