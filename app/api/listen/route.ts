import { NextResponse } from "next/server";
import { speechToText } from "@/lib/sarvam";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const audio = form.get("audio");
    if (!(audio instanceof Blob)) {
      return NextResponse.json({ error: "audio file is required (field name: audio)" }, { status: 400 });
    }
    const languageCode = (form.get("language_code") as string) || "unknown";

    // 4) Saaras — speech to text
    const result = await speechToText(audio, languageCode, "transcribe");
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
