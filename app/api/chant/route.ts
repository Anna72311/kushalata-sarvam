import { NextResponse } from "next/server";
import { chat, textToSpeech } from "@/lib/sarvam";

export const runtime = "nodejs";

const LANG_NAMES: Record<string, string> = {
  "en-IN": "English",
  "mr-IN": "Marathi",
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

function systemPrompt(langName: string) {
  return `You are Kuśalatā, a tutor who turns a sentence into a short chant that is easy to remember.
The user gives a sentence or a fact they want to remember. Write a chant about it in ${langName}, in the script that language uses.
Reply with JSON only, no markdown fences, in exactly this shape:
{"title": "a short title for the chant", "lines": ["line 1", "line 2", "line 3", "line 4"]}
Rules: 4 to 6 short lines; lines rhyme in pairs (AABB); simple everyday words; keep the meaning of the user's sentence; no emoji.`;
}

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
    const { topic, language = "mr-IN" } = await req.json();
    if (!topic || typeof topic !== "string") {
      return NextResponse.json({ error: "topic is required" }, { status: 400 });
    }
    const langName = LANG_NAMES[language] ?? "Marathi";

    // Sarvam 105B — write the chant in the chosen language
    const raw = await chat(
      [
        { role: "system", content: systemPrompt(langName) },
        { role: "user", content: topic },
      ],
      700,
    );
    const chant = parseJson(raw);
    const lines: string[] = Array.isArray(chant.lines)
      ? chant.lines.map((l: unknown) => String(l)).slice(0, 6)
      : [];
    if (!lines.length) throw new Error("Model returned no chant lines");

    // Bulbul — sing-speak the chant
    const audio = await textToSpeech(lines.join("\n"), language);

    return NextResponse.json({
      title: typeof chant.title === "string" ? chant.title : "",
      lines,
      audio,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
