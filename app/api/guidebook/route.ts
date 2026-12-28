import { NextResponse } from "next/server";
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { chat } from "@/lib/sarvam";

export const runtime = "nodejs";

const SYSTEM = `You are Kuśalatā, a tutor. Write a short pocket guidebook for the skill below, for a learner who is about to live the situation.

Reply with JSON only, no markdown fences, in exactly this shape:
{
  "title": "the guidebook title, e.g. Conversational Marathi — Pocket Guidebook",
  "language": "the language the phrases are written in",
  "sections": [
    { "title": "section name, e.g. Greetings",
      "phrases": [
        { "native": "the phrase in the language being learned, in its own script",
          "english": "its English meaning",
          "say": "a simple pronunciation in Latin letters" }
      ]
    }
  ]
}

Write 5 sections with 4 phrases each, 20 phrases in all.
If the skill is a language, write the phrases in that language, in its own script.
If the skill is not a language, write the key terms of the field and put the term in "native".
Keep every phrase short and useful in the first week.`;

type Phrase = { native: string; english: string; say?: string };
type Section = { title: string; phrases: Phrase[] };
type Guide = { title?: string; language?: string; sections?: Section[] };

function parseJson(text: string) {
  const cleaned = text.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  return JSON.parse(start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned);
}

export async function POST(req: Request) {
  try {
    const { skill, situation = "" } = await req.json();
    if (!skill || typeof skill !== "string") {
      return NextResponse.json({ error: "skill is required" }, { status: 400 });
    }

    // Sarvam 105B — write a pocket guidebook for this skill
    const raw = await chat(
      [
        { role: "system", content: SYSTEM },
        { role: "user", content: `Skill: ${skill}\nSituation: ${situation}` },
      ],
      3000,
    );
    const guide = parseJson(raw) as Guide;

    const children: Paragraph[] = [
      new Paragraph({ text: guide.title || `Guidebook: ${skill}`, heading: HeadingLevel.TITLE }),
      new Paragraph({
        children: [new TextRun({ text: `Made by Kuśalatā · Skill: ${skill}`, italics: true })],
      }),
      new Paragraph({
        text: "How to use this guidebook: read the phrase, say it aloud, then listen to it on the website.",
      }),
      new Paragraph({ text: "" }),
    ];

    for (const sec of guide.sections ?? []) {
      children.push(new Paragraph({ text: sec.title, heading: HeadingLevel.HEADING_1 }));
      for (const p of sec.phrases ?? []) {
        children.push(new Paragraph({ children: [new TextRun({ text: p.native, bold: true })] }));
        children.push(new Paragraph({ children: [new TextRun({ text: p.english })] }));
        if (p.say) {
          children.push(
            new Paragraph({ children: [new TextRun({ text: `Say: ${p.say}`, italics: true })] }),
          );
        }
        children.push(new Paragraph({ text: "" }));
      }
    }

    const doc = new Document({ sections: [{ children }] });
    const buffer = await Packer.toBuffer(doc);

    const safeName = skill.replace(/[^a-z0-9]+/gi, "-").toLowerCase().replace(/^-|-$/g, "");
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="kushalata-guidebook-${safeName || "skill"}.docx"`,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
