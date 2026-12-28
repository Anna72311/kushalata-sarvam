import { NextResponse } from "next/server";
import { chat } from "@/lib/sarvam";

export const runtime = "nodejs";

const SYSTEM = `You are Kuśalatā, a tutor who plans how to learn a skill.
The user gives a skill and the time they can study.
Reply with JSON only, no markdown fences, in exactly this shape:
{
  "title": "a short plan title, e.g. Conversational Marathi in 4 weeks",
  "milestones": [
    { "title": "milestone name, 2-5 words", "points": ["one thing to learn or do", "one thing to practise"] }
  ]
}
Rules:
- Exactly 5 milestones, in order from first to last, from beginner to confident.
- Each milestone has exactly 2 short points, each at most 8 words.
- Simple English, written for a beginner.
- Make the milestones specific to this skill.`;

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
    const { skill, minutes = 30, daysPerWeek = 5, weeks = 4 } = await req.json();
    if (!skill || typeof skill !== "string") {
      return NextResponse.json({ error: "skill is required" }, { status: 400 });
    }

    // Sarvam 105B — a five-milestone learning plan for this skill
    const raw = await chat(
      [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: `Skill: ${skill}\nTime: ${minutes} minutes a day, ${daysPerWeek} days a week, for ${weeks} weeks.`,
        },
      ],
      900,
    );
    const data = parseJson(raw);

    const milestones = Array.isArray(data.milestones)
      ? data.milestones.slice(0, 5).map((m: { title?: unknown; points?: unknown }) => ({
          title: String(m.title ?? ""),
          points: Array.isArray(m.points) ? m.points.slice(0, 2).map((p: unknown) => String(p)) : [],
        }))
      : [];

    return NextResponse.json({
      title: typeof data.title === "string" ? data.title : `Learning plan: ${skill}`,
      milestones,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
