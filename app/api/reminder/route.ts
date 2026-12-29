import { NextResponse } from "next/server";

export const runtime = "nodejs";

type Reminder = { email?: string; skill?: string; date?: string; time?: string; title?: string };

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function icsFor({ skill = "your skill", date, time = "08:00", title }: Reminder): string {
  const day = (date ?? "").replace(/-/g, "");
  const hhmm = time.replace(":", "");
  const start = `${day}T${hhmm}00`;
  const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const summary = title || `Kuśalatā: practise ${skill}`;

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Kushalata//Learning Plan//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:kushalata-${Date.now()}@kushalata`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${start}`,
    `DTEND:${start}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:Time to practise ${skill} — open your Kuśalatā learning plan.`,
    "BEGIN:VALARM",
    "TRIGGER:-PT0M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Time to practise",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

// Download the alarm as a calendar file (no email needed).
export async function GET(req: Request) {
  const url = new URL(req.url);
  const ics = icsFor({
    skill: url.searchParams.get("skill") ?? undefined,
    date: url.searchParams.get("date") ?? undefined,
    time: url.searchParams.get("time") ?? undefined,
    title: url.searchParams.get("title") ?? undefined,
  });
  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="kushalata-reminder.ics"',
    },
  });
}

// Send the reminder email with the calendar alarm attached (Resend).
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Reminder;
    const email = (body.email ?? "").trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "A valid email is required" }, { status: 400 });
    }
    if (!body.date) {
      return NextResponse.json({ error: "A date is required" }, { status: 400 });
    }

    const key = process.env.RESEND_API_KEY;
    if (!key) {
      return NextResponse.json(
        {
          error:
            "Email reminders are not switched on for this site yet. Use \"Send it from your email app\" to mail the reminder to yourself, or download the calendar alarm (.ics) — it rings at the time you pick.",
        },
        { status: 503 },
      );
    }

    const ics = icsFor(body);
    const summary = body.title || `Kuśalatā: practise ${body.skill ?? "your skill"}`;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.REMINDER_FROM || "Kushalata <onboarding@resend.dev>",
        to: [email],
        subject: `Kuśalatā reminder — ${summary}`,
        html: `<p>Hello,</p>
<p>This is your Kuśalatā reminder to practise <b>${body.skill ?? "your skill"}</b> on <b>${body.date}</b> at <b>${body.time ?? "08:00"}</b>.</p>
<p>The calendar invite is attached — open it to add the alarm to your calendar.</p>
<p>— Kuśalatā</p>`,
        attachments: [
          {
            filename: "kushalata-reminder.ics",
            content: Buffer.from(ics, "utf-8").toString("base64"),
          },
        ],
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json({ error: `Email service failed (${res.status}): ${text}` }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
