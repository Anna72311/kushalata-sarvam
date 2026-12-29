import { NextResponse } from "next/server";
import { parseModelJson } from "@/lib/json";
import { chat } from "@/lib/sarvam";

export const runtime = "nodejs";
export const maxDuration = 60; // the Parse job can take up to a minute on Vercel Hobby

function collectText(node: unknown, out: string[] = []): string {
  if (Array.isArray(node)) {
    for (const item of node) collectText(item, out);
    return out.join("\n").trim();
  }
  if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      if (typeof v === "string" && (k === "text" || k === "content" || k === "markdown")) {
        out.push(v);
      } else if (typeof v === "object" && v !== null) {
        collectText(v, out);
      }
    }
  }
  return out.join("\n").trim();
}

const SYSTEM = `You are Kuśalatā, a tutor. The learner uploads a document — a chapter, worksheet or set of notes — and you recommend ONE skill to learn from it.

Reply with JSON only, no markdown fences, in exactly this shape:
{
  "skill": "short skill name to learn from this document, e.g. Data Structures in Python",
  "why": "one sentence on why this skill fits the document",
  "fact": "one short, true fact about the subject",
  "while": [
    { "skill": "a small hands-on project or practice to go with it", "why": "one sentence on why it helps", "fact": "one short, true fact about it" },
    { "skill": "...", "why": "...", "fact": "..." },
    { "skill": "...", "why": "...", "fact": "..." }
  ]
}
"while" lists 3 hands-on practice projects, each specific to this document.`;

// Sarvam Vision (Document AI) — parse an uploaded PDF, then Sarvam 105B recommends a skill from it.
export async function POST(req: Request) {
  try {
    const key = process.env.SARVAM_API_KEY;
    if (!key) return NextResponse.json({ error: "SARVAM_API_KEY is not set" }, { status: 500 });

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof Blob)) {
      return NextResponse.json({ error: "file is required (field name: file)" }, { status: 400 });
    }
    const language = (form.get("language") as string) || "en-IN";

    // 1. submit the Parse job
    const upload = new FormData();
    upload.append("file", file, "document.pdf");
    upload.append("language", language);
    upload.append("output_format", "md");

    const submit = await fetch("https://api.sarvam.ai/doc-ai/v1/job/parse", {
      method: "POST",
      headers: { "api-subscription-key": key },
      body: upload,
    });
    if (!submit.ok) throw new Error(`Document AI submit failed (${submit.status}): ${await submit.text()}`);
    const { job_id } = await submit.json();

    // 2. poll until a terminal status
    let status = "";
    for (let i = 0; i < 25; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      const st = await fetch(`https://api.sarvam.ai/doc-ai/v1/job/${job_id}/status`, {
        headers: { "api-subscription-key": key },
      });
      status = (await st.json()).status;
      if (["completed", "partially_completed", "failed", "rejected"].includes(status)) break;
    }
    if (status === "failed" || status === "rejected") {
      return NextResponse.json({ error: `Document AI job ${status}` }, { status: 502 });
    }

    // 3. fetch the results and pull the text out
    const res = await fetch(`https://api.sarvam.ai/doc-ai/v1/job/${job_id}/results`, {
      headers: { "api-subscription-key": key },
    });
    if (!res.ok) throw new Error(`Document AI results failed (${res.status}): ${await res.text()}`);

    const text = collectText(await res.json());
    if (!text) return NextResponse.json({ error: "No text found in this PDF" }, { status: 422 });

    // 4. Sarvam 105B — recommend a skill from the document
    const raw = await chat(
      [
        { role: "system", content: SYSTEM },
        { role: "user", content: `Document text:\n\n${text.slice(0, 5000)}` },
      ],
      2500,
    );
    const plan = parseModelJson(raw);

    return NextResponse.json({ ...plan, chars: text.length });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
