"use client";

import { useRef, useState } from "react";
import Nav from "@/components/Nav";
import Loading from "@/components/Loading";
import guidebook from "@/data/guidebook.json";

type Chant = { title: string; lines: string[]; audio: string };

const LANGS = [
  { code: "en-IN", label: "English" },
  ...guidebook.languages.map((l) => ({ code: l.code, label: l.label })),
];

export default function ChantPage() {
  const [topic, setTopic] = useState("");
  const [lang, setLang] = useState("mr-IN");
  const [chant, setChant] = useState<Chant | null>(null);
  const [status, setStatus] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  async function makeChant() {
    const text = topic.trim();
    if (!text) {
      setStatus("Type a sentence you want to remember.");
      return;
    }
    setStatus("Writing your chant…");
    setChant(null);
    try {
      const res = await fetch("/api/chant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: text, language: lang }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "failed");
      setChant(data);
      setStatus("");
      const el = audioRef.current;
      if (el && data.audio) {
        el.src = `data:audio/wav;base64,${data.audio}`;
        el.play().catch(() => {});
      }
    } catch (err) {
      setStatus("Could not make the chant: " + (err instanceof Error ? err.message : "unknown error"));
    }
  }

  return (
    <>
      <Nav active="/chant" />

      <main className="wrap">
        <section className="home-col">
          <img
            className="illustration"
            src="/chant-illustration.png"
            alt="A learner with headphones writing down a chant"
          />

          <h1>Chant</h1>
          <p className="sub">
            Give a sentence you want to remember — Kuśalatā turns it into a short chant you can listen to.
          </p>

          <div className="lang-tabs" style={{ flexWrap: "wrap" }}>
            {LANGS.map((l) => (
              <button
                key={l.code}
                className={l.code === lang ? "active" : ""}
                onClick={() => setLang(l.code)}
              >
                {l.label}
              </button>
            ))}
          </div>

          <div className="prompt-row">
            <input
              id="chant-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") makeChant();
              }}
              placeholder="e.g. The water cycle: evaporation, condensation, rain"
            />
            <button className="primary" onClick={makeChant} disabled={status === "Writing your chant…"}>
              {status === "Writing your chant…" ? "Writing…" : "Make my chant →"}
            </button>
          </div>

          {status === "Writing your chant…" ? <Loading text="Writing your chant…" /> : status && <div className="status">{status}</div>}

          {chant && (
            <div className="game-card" style={{ marginTop: 18 }}>
              <div className="tag">{chant.title ? chant.title.toUpperCase() : "YOUR CHANT"}</div>
              {chant.lines.map((line, i) => (
                <p key={i} className="chant-line">
                  {line}
                </p>
              ))}
              <button
                className="primary wide"
                onClick={() => {
                  const el = audioRef.current;
                  if (el) {
                    el.src = `data:audio/wav;base64,${chant.audio}`;
                    el.play().catch(() => {});
                  }
                }}
              >
                <span>▶ Play the chant</span>
              </button>
              <button onClick={makeChant} style={{ marginTop: 10 }}>
                Make it again
              </button>
            </div>
          )}

          <audio ref={audioRef} style={{ display: "none" }} />
        </section>
      </main>
    </>
  );
}
