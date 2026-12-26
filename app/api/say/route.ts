import { NextResponse } from "next/server";
import { textToSpeech } from "@/lib/sarvam";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { text, language = "hi-IN" } = await req.json();
    if (!text || typeof text !== "string") {
      return NextResponse.json({ error: "text is required" }, { status: 400 });
    }
    const audio = await textToSpeech(text, language);
    return NextResponse.json({ audio });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
