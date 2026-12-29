"use client";

import { useState } from "react";
import Nav from "@/components/Nav";
import Loading from "@/components/Loading";

type Skill = { skill: string; why: string };
type Discovery = { title: string; detail: string };
type Trends = { domain: string; skills: Skill[]; discoveries: Discovery[] };

const EXAMPLES = [
  "I'm a computer student in AI",
  "I'm a nursing student",
  "I work in a bank",
  "I'm a mechanical engineering student",
];

export default function TrendsPage() {
  const [about, setAbout] = useState("");
  const [data, setData] = useState<Trends | null>(null);
  const [status, setStatus] = useState("");

  async function lookUp(text: string) {
    const q = text.trim();
    if (!q) {
      setStatus("Tell us your field first, e.g. \"I'm a computer student in AI\".");
      return;
    }
    setStatus("Looking up 2026…");
    setData(null);
    try {
      const res = await fetch("/api/trends", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ about: q }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "failed");
      setData(d);
      setStatus("");
    } catch (err) {
      setStatus("Could not look this up: " + (err instanceof Error ? err.message : "unknown error"));
    }
  }

  return (
    <>
      <Nav active="/trends" />

      <main className="wrap">
        <section className="home-col">
          <img
            className="illustration"
            src="/skills-illustration.jpg"
            alt="A wooden figure climbing steps towards a block marked SKILLS"
          />

          <h1>Popular skills</h1>
          <p className="sub">
            Tell us your field — we&apos;ll show the skills in demand in 2026 and three things discovered
            in that field recently.
          </p>

          <div className="prompt-row">
            <input
              id="about"
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") lookUp(about);
              }}
              placeholder="e.g. I'm a computer student in AI"
            />
            <button
              className="primary"
              onClick={() => lookUp(about)}
              disabled={status === "Looking up 2026…"}
            >
              {status === "Looking up 2026…" ? "Looking…" : "Show me →"}
            </button>
          </div>

          <div className="lang-tabs" style={{ flexWrap: "wrap", marginTop: 10 }}>
            {EXAMPLES.map((e) => (
              <button key={e} onClick={() => { setAbout(e); lookUp(e); }}>
                {e}
              </button>
            ))}
          </div>

          {status === "Looking up 2026…" ? <Loading text="Looking up 2026…" /> : status && <div className="status">{status}</div>}

          {data && (
            <>
              <div className="divider">
                <span>{data.domain ? data.domain.toUpperCase() : "YOUR FIELD"}</span>
              </div>

              <div className="skill-card">
                <h2>Top 3 skills to learn this year</h2>
                {data.skills.map((s, i) => (
                  <p key={i}>
                    <b>{i + 1}. {s.skill}</b> — {s.why}
                  </p>
                ))}
              </div>

              <div className="fact-card" style={{ marginTop: 14 }}>
                <div className="tag">FRESH DISCOVERIES IN YOUR FIELD</div>
                {data.discoveries.map((d, i) => (
                  <p key={i} style={{ marginBottom: 10 }}>
                    <b>{d.title}</b> — {d.detail}
                  </p>
                ))}
              </div>

              <p className="note" style={{ marginTop: 12 }}>
                Written by Sarvam 105B from what it knows — check a recent source before you quote it.
              </p>
            </>
          )}
        </section>
      </main>
    </>
  );
}
