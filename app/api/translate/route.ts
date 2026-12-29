import { NextResponse } from "next/server";
import { translate } from "@/lib/sarvam";

export const runtime = "nodejs";
export const maxDuration = 60;

// Translate a batch of English UI strings into one Indian language (Sarvam-Translate).
export async function POST(req: Request) {
  try {
    const { texts, language } = await req.json();
    if (!Array.isArray(texts) || texts.length === 0) {
      return NextResponse.json({ error: "texts[] is required" }, { status: 400 });
    }
    if (!language || language === "en-IN") {
      return NextResponse.json({ translations: texts });
    }

    const list = texts.slice(0, 40).map((t: unknown) => String(t).slice(0, 400));
    const out: string[] = new Array(list.length).fill("");

    // a few at a time, so we do not flood the translation API
    let cursor = 0;
    async function worker() {
      while (cursor < list.length) {
        const i = cursor++;
        try {
          out[i] = (await translate(list[i], "en-IN", language, "sarvam-translate:v1")) || list[i];
        } catch {
          out[i] = list[i];
        }
      }
    }

    await Promise.all(
      Array.from({ length: Math.min(6, list.length) }, () => worker()),
    );

    return NextResponse.json({ translations: out });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
