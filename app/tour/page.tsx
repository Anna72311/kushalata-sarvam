"use client";

import { useEffect, useRef, useState } from "react";
import Nav from "@/components/Nav";
import guidebook from "@/data/guidebook.json";
import tour from "@/data/tour.json";

type StopData = {
  title: string;
  text: string;
  phrase: string;
  audio: string;
  phraseAudio: string;
  total: number;
};

const LANGS = guidebook.languages.map((l) => ({ code: l.code, label: l.label }));
const TOTAL = tour.stops.length;

export default function TourPage() {
  const [lang, setLang] = useState("mr-IN");
  const [index, setIndex] = useState(0);
  const [data, setData] = useState<StopData | null>(null);
  const [status, setStatus] = useState("");
  const cache = useRef<Map<string, StopData>>(new Map());
  const audioRef = useRef<HTMLAudioElement | null>(null);

  function play(audio: string) {
    const el = audioRef.current;
    if (el && audio) {
      el.src = `data:audio/wav;base64,${audio}`;
      el.play().catch(() => {});
    }
  }

  async function load(i: number, l: string) {
    const key = `${l}:${i}`;
    const hit = cache.current.get(key);
    if (hit) {
      setData(hit);
      setStatus("");
      play(hit.audio);
      return;
    }
    setData(null);
    setStatus("Preparing this stop…");
    try {
      const res = await fetch("/api/tour", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stop: i, language: l }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "failed");
      cache.current.set(key, d);
      setData(d);
      setStatus("");
      play(d.audio);
    } catch (err) {
      setStatus("Could not load this stop: " + (err instanceof Error ? err.message : "unknown error"));
    }
  }

  useEffect(() => {
    load(index, lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, lang]);

  return (
    <>
      <Nav active="/tour" />
      <main className="wrap">
        <section className="home-col">
          <h1>Audio tour</h1>
          <p className="sub">
            {tour.title}. {tour.intro}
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

          <div className="progress-row">
            <div className="bar">
              <div style={{ width: `${((index + 1) / TOTAL) * 100}%` }} />
            </div>
            <span className="muted">
              Stop {index + 1} of {TOTAL}
            </span>
          </div>

          {status && <div className="status">{status}</div>}

          {data && (
            <div className="game-card">
              <div className="tag">{data.title.toUpperCase()}</div>
              <p className="phrase-native" style={{ lineHeight: 1.5 }}>
                {data.text}
              </p>

              <button className="primary wide" onClick={() => play(data.audio)}>
                <span>▶ Play the narration</span>
              </button>

              <div className="skill-card while-card" style={{ marginTop: 14 }}>
                <div className="tag">SAY THIS HERE</div>
                <p className="phrase-native">{data.phrase}</p>
                <button className="hear-btn" onClick={() => play(data.phraseAudio)}>
                  Hear the phrase
                </button>
              </div>
            </div>
          )}

          <div className="prompt-row" style={{ marginTop: 14 }}>
            <button disabled={index === 0} onClick={() => setIndex((i) => Math.max(0, i - 1))}>
              ← Previous stop
            </button>
            <button
              className="primary"
              disabled={index >= TOTAL - 1}
              onClick={() => setIndex((i) => Math.min(TOTAL - 1, i + 1))}
            >
              Next stop →
            </button>
          </div>

          <audio ref={audioRef} style={{ display: "none" }} />
        </section>
      </main>
    </>
  );
}
