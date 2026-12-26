import { NextResponse } from "next/server";
import guidebook from "@/data/guidebook.json";
import { textToSpeech, translate } from "@/lib/sarvam";

export const runtime = "nodejs";

type Phrase = { en: string; native: string; say: string; speak: string };

function phrasesFor(langCode: string): Phrase[] {
  const lang = guidebook.languages.find((l) => l.code === langCode);
  if (!lang) return [];
  return lang.sections.flatMap((s) => s.phrases) as Phrase[];
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function POST(req: Request) {
  try {
    const { language = "mr-IN" } = await req.json();
    const phrases = phrasesFor(language);
    if (!phrases.length) {
      return NextResponse.json({ error: "no phrases for this language" }, { status: 400 });
    }

    const pick = phrases[Math.floor(Math.random() * phrases.length)];
    const distractors = shuffle(phrases.filter((p) => p.en !== pick.en)).slice(0, 3);
    const options = shuffle([pick.en, ...distractors.map((d) => d.en)]);
    const answerIndex = options.indexOf(pick.en);

    // Bulbul — the phrase the learner hears
    const audio = await textToSpeech(pick.speak, language);

    // Mayura — the phrase's meaning shown in the language they are learning
    const meaningInYourLanguage = await translate(pick.en, "en-IN", language, "mayura:v1");

    return NextResponse.json({
      audio,
      options,
      answerIndex,
      meaning: pick.en,
      meaningInYourLanguage,
      native: pick.native,
      say: pick.say,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
