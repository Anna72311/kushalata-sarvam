import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Sarvam Prism — Decisions API. Sorts the sentence into a skill category.
export async function POST(req: Request) {
  try {
    const key = process.env.SARVAM_API_KEY;
    if (!key) return NextResponse.json({ error: "SARVAM_API_KEY is not set" }, { status: 500 });

    const { situation } = await req.json();
    if (!situation || typeof situation !== "string") {
      return NextResponse.json({ error: "situation is required" }, { status: 400 });
    }

    const res = await fetch("https://api.sarvam.ai/v2/systemone", {
      method: "POST",
      headers: { "api-subscription-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "sarvam-prism",
        state: situation,
        questions: {
          category: {
            type: "choice",
            instructions: "Which kind of skill does this person most need to learn?",
            criteria: {
              language: "Learning a local or foreign language: moving city, travelling, new neighbours",
              career: "A work or job skill: new role, interview, promotion, new tools",
              study: "An academic subject or exam preparation",
              everyday: "A practical everyday skill: cooking, driving, money, health",
            },
          },
        },
      }),
    });
    if (!res.ok) throw new Error(`Sarvam Prism failed (${res.status}): ${await res.text()}`);

    const data = await res.json();
    const a = data.answers?.category ?? {};
    return NextResponse.json({
      category: a.choice,
      confidence: a.confidence,
      probabilities: a.probabilities,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
