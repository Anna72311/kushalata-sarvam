import { NextResponse } from "next/server";
import { translate } from "@/lib/sarvam";

export const runtime = "nodejs";
export const maxDuration = 60;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Translate a batch of English UI strings into one Indian language (Sarvam-Translate).
// Returns null for a string that could not be translated, so the client does not cache it.
export async function POST(req: Request) {
  try {
    const { texts, language } = await req.json();
    if (!Array.isArray(texts) || texts.length === 0) {
      return NextResponse.json({ error: "texts[] is required" }, { status: 400 });
    }
    if (!language || language === "en-IN") {
      return NextResponse.json({ translations: texts });
    }

    const list = texts.slice(0, 30).map((t: unknown) => String(t).slice(0, 400));
    const out: (string | null)[] = new Array(list.length).fill(null);
    let failed = 0;

    let cursor = 0;
    async function worker() {
      while (cursor < list.length) {
        const i = cursor++;
        const text = list[i];
        // one retry after a short pause, in case of a rate limit or a blip
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const tr = await translate(text, "en-IN", language, "sarvam-translate:v1");
            if (tr) {
              out[i] = tr;
              break;
            }
          } catch {
            // try again
          }
          if (attempt === 0) await sleep(500);
        }
        if (out[i] === null) failed++;
      }
    }

    await Promise.all(Array.from({ length: Math.min(4, list.length) }, () => worker()));

    if (failed === list.length) {
      return NextResponse.json(
        { error: "Sarvam-Translate could not translate these strings. Try again in a moment." },
        { status: 502 },
      );
    }

    return NextResponse.json({ translations: out });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
