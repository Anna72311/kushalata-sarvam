import { NextResponse } from "next/server";
import { decide } from "@/lib/sarvam";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { scores = [] } = await req.json();

    const state = JSON.stringify({
      recentScores: Array.isArray(scores) ? scores.slice(-20) : [],
    });

    // Sarvam Prism — pick what to revise next from the past scores
    const answers = await decide(state, {
      next: {
        type: "choice",
        instructions:
          "Which activity should the learner revise next? Pick the one they are weakest at (lowest accuracy, or never tried).",
        criteria: {
          listen: "Listen and pick — hear a phrase and choose its meaning (Bulbul, Mayura)",
          complete: "Complete the sentence — speak the missing word (105B, Saaras, Bulbul)",
          match: "Match the pairs — join a phrase to its English meaning",
          scramble: "Build the sentence — tap the words in the right order",
          conversation: "Final challenge — hold a two-minute conversation (105B Conversations, Saaras, Bulbul)",
        },
      },
    });

    const a = answers.next ?? {};
    return NextResponse.json({
      next: a.choice ?? "listen",
      confidence: a.confidence ?? 0,
      probabilities: a.probabilities ?? {},
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
