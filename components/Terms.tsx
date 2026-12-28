"use client";

import { useEffect, useRef, useState } from "react";
import guidebook from "@/data/guidebook.json";
import termsData from "@/data/terms.json";

type Group = { id: string; label: string; terms: string[] };

const LANGS = guidebook.languages.map((l) => ({ code: l.code, label: l.label }));

export default function Terms({ kind }: { kind: "professions" | "daily" }) {
  const groups = termsData[kind] as Group[];
  const [lang, setLang] = useState("mr-IN");
  const [groupId, setGroupId] = useState(groups[0].id);
  const [translated, setTranslated] = useState<Record<string, string>>({});
  const [status, setStatus] = useState("");
  const [playing, setPlaying] = useState<string | null>(null);
  const textCache = useRef<Map<string, string>>(new Map());
  const audioCache = useRef<Map<string, string>>(new Map());
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const group = groups.find((g) => g.id === groupId) ?? groups[0];

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setStatus("Translating…");
      try {
        const missing = group.terms.filter((t) => !textCache.current.has(`${lang}:${t}`));
        if (missing.length) {
          const res = await fetch("/api/terms", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ terms: missing, language: lang }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error ?? "failed");
          (data.translations as string[]).forEach((tr, i) =>
            textCache.current.set(`${lang}:${missing[i]}`, tr),
          );
        }
        if (cancelled) return;
        const next: Record<string, string> = {};
        group.terms.forEach((t) => {
          next[t] = textCache.current.get(`${lang}:${t}`) ?? "";
        });
        setTranslated(next);
        setStatus("");
      } catch (err) {
        if (!cancelled) {
          setStatus("Could not translate: " + (err instanceof Error ? err.message : "unknown error"));
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [lang, group]);

  async function hear(term: string) {
    const text = translated[term];
    if (!text) return;
    const key = `${lang}:${text}`;
    try {
      let audio = audioCache.current.get(key);
      if (!audio) {
        setPlaying(term);
        const res = await fetch("/api/say", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, language: lang }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "failed");
        audio = data.audio as string;
        audioCache.current.set(key, audio);
      }
      const el = audioRef.current;
      if (el) {
        el.src = `data:audio/wav;base64,${audio}`;
        await el.play();
      }
    } catch (err) {
      setStatus("Could not play this word: " + (err instanceof Error ? err.message : "unknown error"));
    } finally {
      setPlaying(null);
    }
  }

  return (
    <>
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

      <div className="lang-tabs" style={{ flexWrap: "wrap" }}>
        {groups.map((g) => (
          <button
            key={g.id}
            className={g.id === group.id ? "active" : ""}
            onClick={() => setGroupId(g.id)}
          >
            {g.label}
          </button>
        ))}
      </div>

      {status && <div className="status">{status}</div>}

      <div className="guide-section" style={{ marginTop: 12 }}>
        <div className="phrase-list">
          {group.terms.map((t) => (
            <div className="phrase-row" key={t}>
              <div className="phrase-text">
                <div className="phrase-en">{t}</div>
                <div className="phrase-native">{translated[t] || "…"}</div>
              </div>
              <button
                className="hear-btn"
                onClick={() => hear(t)}
                disabled={!translated[t] || playing === t}
              >
                {playing === t ? "…" : "Hear"}
              </button>
            </div>
          ))}
        </div>
      </div>

      <audio ref={audioRef} style={{ display: "none" }} />
    </>
  );
}
