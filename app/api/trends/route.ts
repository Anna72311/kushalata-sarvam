import { NextResponse } from "next/server";
import { parseModelJson } from "@/lib/json";
import { chat } from "@/lib/sarvam";

export const runtime = "nodejs";

const SYSTEM = `You are Kuśalatā, a career and learning guide for Indian students and workers.
The user describes who they are, for example "I'm a computer student in AI".
Reply with JSON only, no markdown fences, in exactly this shape:
{
  "domain": "the field in 2-4 words",
  "skills": [
    { "skill": "a skill in demand in 2026 in this field, 2-5 words", "why": "one sentence on why it matters now" }
  ],
  "discoveries": [
    { "title": "a recent development or discovery in this field, short title", "detail": "one sentence explaining it simply" }
  ]
}
Rules:
- Exactly 3 skills and exactly 3 discoveries.
- Use real, widely reported developments from 2024-2026. Never invent a name, a date or a number.
- Write for a student: simple words, no jargon.`;


export async function POST(req: Request) {
  try {
    const { about } = await req.json();
    if (!about || typeof about !== "string") {
      return NextResponse.json({ error: "about is required" }, { status: 400 });
    }

    // Sarvam 105B — top skills and recent discoveries for the field
    const raw = await chat(
      [
        { role: "system", content: SYSTEM },
        { role: "user", content: about },
      ],
      1500,
    );
    const data = parseModelJson(raw);

    const skills = Array.isArray(data.skills)
      ? data.skills.slice(0, 3).map((s: { skill?: unknown; why?: unknown }) => ({
          skill: String(s.skill ?? ""),
          why: String(s.why ?? ""),
        }))
      : [];
    const discoveries = Array.isArray(data.discoveries)
      ? data.discoveries.slice(0, 3).map((d: { title?: unknown; detail?: unknown }) => ({
          title: String(d.title ?? ""),
          detail: String(d.detail ?? ""),
        }))
      : [];

    return NextResponse.json({
      domain: typeof data.domain === "string" ? data.domain : "",
      skills,
      discoveries,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
