import { NextResponse } from "next/server";
import { translate } from "@/lib/sarvam";

export const runtime = "nodejs";

// Mayura — translate a list of English work / daily-life terms into the chosen language.
export async function POST(req: Request) {
  try {
    const { terms, language = "mr-IN" } = await req.json();
    if (!Array.isArray(terms) || terms.length === 0) {
      return NextResponse.json({ error: "terms[] is required" }, { status: 400 });
    }

    const translations = await Promise.all(
      terms.map(async (t: string) => {
        try {
          const out = await translate(String(t), "en-IN", language, "mayura:v1");
          return out || t;
        } catch {
          return t;
        }
      }),
    );

    return NextResponse.json({ translations });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
