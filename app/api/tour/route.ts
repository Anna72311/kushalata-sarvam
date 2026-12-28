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

    // Mayura — narration and key phrase in the learner's language
    const [text, phrase] = await Promise.all([
      translate(s.text, "en-IN", language, "mayura:v1"),
      translate(s.phrase, "en-IN", language, "mayura:v1"),
    ]);

    // Bulbul — narrate the stop and the phrase
    const [audio, phraseAudio] = await Promise.all([
      textToSpeech(text || s.text, language),
      textToSpeech(phrase || s.phrase, language),
    ]);

    return NextResponse.json({
      title: s.title,
      text: text || s.text,
      phrase: phrase || s.phrase,
      audio,
      phraseAudio,
      total: tour.stops.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
