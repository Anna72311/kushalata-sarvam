"use client";

import { useRef, useState } from "react";
import Nav from "@/components/Nav";
import Loading from "@/components/Loading";
import Robot from "@/components/Robot";
import guidebook from "@/data/guidebook.json";

const LANGS = [
  { code: "en-IN", label: "English" },
  ...guidebook.languages.map((l) => ({ code: l.code, label: l.label })),
];

type Turn = { role: "user" | "assistant"; content: string };

export default function TutorPage() {
  const [language, setLanguage] = useState("en-IN");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [typed, setTyped] = useState("");
  const [status, setStatus] = useState("");
  const [recording, setRecording] = useState(false);
  const [bot, setBot] = useState<"idle" | "listening" | "thinking" | "speaking">("idle");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const turnsRef = useRef<Turn[]>([]);

  function updateTurns(t: Turn[]) {
    turnsRef.current = t;
    setTurns(t);
  }

  function play(audio: string) {
    const el = audioRef.current;
    if (el && audio) {
      el.src = `data:audio/wav;base64,${audio}`;
      el.onended = () => setBot("idle");
      el.play().catch(() => {});
      setBot("speaking");
    }
  }

  async function ask(text: string) {
    const q = text.trim();
    if (!q) return;
    const history = turnsRef.current.slice(-8);
    updateTurns([...turnsRef.current, { role: "user", content: q }]);
    setStatus("Thinking…");
    setBot("thinking");
    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, history, language }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "failed");
      updateTurns([...turnsRef.current, { role: "assistant", content: data.reply }]);
      setStatus("");
      play(data.audio);
    } catch (err) {
      setBot("idle");
      setStatus("Something went wrong: " + (err instanceof Error ? err.message : "unknown error"));
    }
  }

  async function toggleRec() {
    const rec = recorderRef.current;
    if (rec && rec.state === "recording") {
      rec.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => chunksRef.current.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const form = new FormData();
        form.append("audio", blob, "question.webm");
        form.append("language_code", language);
        setStatus("Transcribing…");
        setBot("thinking");
        try {
          const res = await fetch("/api/listen", { method: "POST", body: form });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error ?? "could not transcribe");
          setStatus("");
          await ask(data.transcript ?? "");
        } catch {
          setBot("idle");
          setStatus("Could not transcribe.");
        }
      };
      mr.start();
      recorderRef.current = mr;
      setRecording(true);
      setBot("listening");
    } catch {
      setBot("idle");
      setStatus("Microphone permission was blocked.");
    }
  }

  function restart() {
    updateTurns([]);
    setStatus("");
    setTyped("");
    setBot("idle");
  }

  return (
    <>
      <Nav active="/tutor" />

      <main className="wrap">
        <section className="home-col">
          <h1>Voice tutor</h1>

          <Robot state={bot} />

          <div className="lang-tabs" style={{ flexWrap: "wrap" }}>
            {LANGS.map((l) => (
              <button
                key={l.code}
                className={l.code === language ? "active" : ""}
                onClick={() => setLanguage(l.code)}
              >
                {l.label}
              </button>
            ))}
          </div>

          {turns.length === 0 && (
            <div className="skill-card">
              <h2>Start the class</h2>
              <p className="muted">
                Tap <b>Ask by voice</b> and say your question — &ldquo;Explain photosynthesis&rdquo;,
                &ldquo;Solve 2x + 3 = 11&rdquo;, &ldquo;What is a noun?&rdquo;
              </p>
              <button className="primary" onClick={() => ask("Hello, I am ready to start.")}>
                Start the class →
              </button>
            </div>
          )}

          {turns.length > 0 && (
            <div className="chat" style={{ marginTop: 14 }}>
              {turns.map((t, i) => (
                <div key={i} className={"bubble " + t.role}>
                  {t.content}
                </div>
              ))}
            </div>
          )}

          {status === "Thinking…" ? (
            <Loading text="The tutor is thinking…" />
          ) : (
            status && status !== "Transcribing…" && <div className="status">{status}</div>
          )}

          <div className="prompt-row" style={{ marginTop: 14 }}>
            <input
              id="tutor-question"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  ask(typed);
                  setTyped("");
                }
              }}
              placeholder="Or type your question…"
            />
            <button
              onClick={() => {
                ask(typed);
                setTyped("");
              }}
            >
              Ask
            </button>
            <button className="primary" onClick={toggleRec}>
              {recording ? "Stop and ask" : "Ask by voice"}
            </button>
          </div>

          {turns.length > 0 && (
            <button onClick={restart} style={{ marginTop: 10 }}>
              Start again
            </button>
          )}

          <audio ref={audioRef} style={{ display: "none" }} />
        </section>
      </main>
    </>
  );
}
