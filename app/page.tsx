"use client";

import { useRef, useState } from "react";
import guidebook from "@/data/guidebook.json";

type Phrase = { en: string; native: string; say: string; speak: string };
type Section = { title: string; phrases: Phrase[] };
type Lang = {
  code: string;
  label: string;
  title: string;
  note: string;
  footer: string;
  sections: Section[];
};

const LANGS = guidebook.languages as Lang[];

export default function GuidebookPage() {
  const [langCode, setLangCode] = useState("mr-IN");
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [error, setError] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cache = useRef<Map<string, string>>(new Map());

  const lang = LANGS.find((l) => l.code === langCode) ?? LANGS[0];

  async function hear(text: string, key: string) {
    setError("");
    try {
      let audio = cache.current.get(key);
      if (!audio) {
        setPlayingKey(key);
        const res = await fetch("/api/say", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, language: langCode }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Could not generate audio");
        audio = data.audio as string;
        cache.current.set(key, audio);
      }
      const el = audioRef.current;
      if (el) {
        el.src = `data:audio/wav;base64,${audio}`;
        await el.play();
      }
    } catch (err) {
      setError("Could not play this phrase: " + (err instanceof Error ? err.message : "unknown error"));
    } finally {
      setPlayingKey(null);
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="brand">कुशलता · Kuśalatā</div>
        <nav className="navlinks">
          <a href="/">Home</a>
          <a href="/#dashboard">Dashboard</a>
          <a href="/#games">Interactive Games</a>
          <a href="/guidebook" className="active">The Traveller&apos;s guidebook</a>
        </nav>
        <div className="nav-right">
          <div className="avatar">A</div>
        </div>
      </header>

      <main className="wrap">
        <section className="home-col">
          <h1>The Traveller&apos;s guidebook</h1>
          <p className="sub">
            Everyday conversations for your new city. Pick a language, then tap <b>Hear</b> on any phrase.
          </p>

          <div className="lang-tabs">
            {LANGS.map((l) => (
              <button
                key={l.code}
                className={l.code === langCode ? "active" : ""}
                onClick={() => setLangCode(l.code)}
              >
                {l.label}
              </button>
            ))}
          </div>

          <p className="note">{lang.note}</p>
          {error && <div className="status">{error}</div>}

          {lang.sections.map((s, i) => (
            <details key={s.title} className="guide-section" open={i === 0}>
              <summary>{s.title}</summary>
              <div className="phrase-list">
                {s.phrases.map((p, j) => {
                  const key = `${langCode}:${p.speak}`;
                  return (
                    <div className="phrase-row" key={key + j}>
                      <div className="phrase-text">
                        <div className="phrase-en">{p.en}</div>
                        <div className="phrase-native">{p.native}</div>
                        <div className="muted">{p.say}</div>
                      </div>
                      <button
                        className="hear-btn"
                        onClick={() => hear(p.speak, key)}
                        disabled={playingKey === key}
                      >
                        {playingKey === key ? "…" : "Hear"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </details>
          ))}

          <p className="note">{lang.footer}</p>
          <audio ref={audioRef} style={{ display: "none" }} />
        </section>
      </main>
    </>
  );
}
