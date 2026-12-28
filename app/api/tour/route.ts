import { NextResponse } from "next/server";
import tour from "@/data/tour.json";
import { textToSpeech, translate } from "@/lib/sarvam";

export const runtime = "nodejs";

// Audio tour: translate one stop into the chosen language and narrate it with Bulbul.
export async function POST(req: Request) {
  try {
    const { stop = 0, language = "mr-IN" } = await req.json();
    const s = tour.stops[Number(stop)];
    if (!s) return NextResponse.json({ error: "unknown stop" }, { status: 400 });

    // Mayura — the narration in the learner's language (English needs no translation)
    const text =
      language === "en-IN"
        ? s.text
        : (await translate(s.text, "en-IN", language, "mayura:v1")) || s.text;

    // Bulbul — narrate the stop
    const audio = await textToSpeech(text, language);

    return NextResponse.json({
      title: s.title,
      text,
      audio,
      total: tour.stops.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
