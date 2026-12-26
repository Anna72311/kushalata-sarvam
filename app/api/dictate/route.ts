import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Dictate — turns a short recording into clean, finished text.
export async function POST(req: Request) {
  try {
    const key = process.env.SARVAM_API_KEY;
    if (!key) return NextResponse.json({ error: "SARVAM_API_KEY is not set" }, { status: 500 });

    const form = await req.formData();
    const audio = form.get("audio");
    if (!(audio instanceof Blob)) {
      return NextResponse.json({ error: "audio file is required (field name: audio)" }, { status: 400 });
    }
    const languageCode = (form.get("language_code") as string) || "hi-IN";

    const out = new FormData();
    out.append("file", audio, "clip.webm");
    out.append("language_code", languageCode);

    const res = await fetch("https://api.sarvam.ai/v2/dictate", {
      method: "POST",
      headers: { "api-subscription-key": key },
      body: out,
    });
    if (!res.ok) throw new Error(`Dictate failed (${res.status}): ${await res.text()}`);

    const data = await res.json();
    return NextResponse.json({ text: data.text ?? "", transcript: data.transcript ?? "" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
