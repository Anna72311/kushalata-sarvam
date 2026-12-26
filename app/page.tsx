"use client";

import { useEffect, useRef, useState } from "react";
import guidebook from "@/data/guidebook.json";
import { addScore } from "@/lib/scores";

const LANGS = guidebook.languages.map((l) => ({ code: l.code, label: l.label }));

type GameId = "listen" | "complete" | "conversation";
const GAMES: { id: GameId; label: string; models: string }[] = [
  { id: "listen", label: "Listen and pick", models: "Bulbul + Mayura" },
  { id: "complete", label: "Complete the sentence", models: "105B + Saaras + Bulbul" },
  { id: "conversation", label: "Final challenge", models: "105B Conversations + Saaras + Bulbul" },
];

function normalize(s: string) {
  return s
    .toLowerCase()
    .replace(/[.,!?।;:"'()\-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export default function GamesPage() {
  const [language, setLanguage] = useState("mr-IN");
  const [game, setGame] = useState<GameId>("listen");

  useEffect(() => {
    const g = new URLSearchParams(window.location.search).get("game");
    if (g === "listen" || g === "complete" || g === "conversation") setGame(g);
  }, []);

  return (
    <>
      <header className="topbar">
        <div className="brand">कुशलता · Kuśalatā</div>
        <nav className="navlinks">
          <a href="/">Home</a>
          <a href="/dashboard">Dashboard</a>
          <a href="/games" className="active">Interactive Games</a>
          <a href="/guidebook">The Traveller&apos;s guidebook</a>
        </nav>
        <div className="nav-right">
          <div className="avatar">A</div>
        </div>
      </header>

      <main className="wrap">
        <section className="home-col">
          <h1>Interactive Games</h1>
          <p className="sub">Practise your phrases — listen, speak and hold a conversation.</p>

          <div className="lang-tabs">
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

          <div className="lang-tabs">
            {GAMES.map((g) => (
              <button key={g.id} className={g.id === game ? "active" : ""} onClick={() => setGame(g.id)}>
                {g.label}
              </button>
            ))}
          </div>

          {game === "listen" && <ListenGame language={language} />}
          {game === "complete" && <CompleteGame language={language} />}
          {game === "conversation" && <ConversationGame language={language} />}
        </section>
      </main>
    </>
  );
}

/* ---------------- 1. Listen and pick ---------------- */

type ListenQ = {
  audio: string;
  options: string[];
  answerIndex: number;
  meaning: string;
  meaningInYourLanguage: string;
  native: string;
  say: string;
};

function ListenGame({ language }: { language: string }) {
  const [q, setQ] = useState<ListenQ | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  function play(audio: string) {
    const el = audioRef.current;
    if (el) {
      el.src = `data:audio/wav;base64,${audio}`;
      el.play().catch(() => {});
    }
  }

  async function next() {
    setStatus("Loading a phrase…");
    setPicked(null);
    setQ(null);
    try {
      const res = await fetch("/api/game/listen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "failed");
      setQ(data);
      setStatus("");
      play(data.audio);
    } catch (err) {
      setStatus("Could not load a phrase: " + (err instanceof Error ? err.message : "unknown error"));
    }
  }

  useEffect(() => {
    next();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  function choose(i: number) {
    if (picked !== null || !q) return;
    setPicked(i);
    addScore({ activity: "listen", correct: i === q.answerIndex ? 1 : 0, total: 1, at: Date.now() });
  }

  return (
    <div className="game-card">
      <div className="tag">LISTEN AND PICK</div>
      <p className="muted">Hear a phrase, then choose what it means.</p>

      {status && <div className="status">{status}</div>}

      {q && (
        <>
          <button className="primary wide" onClick={() => play(q.audio)}>
            <span>▶ Play the phrase</span>
          </button>

          <div className="options">
            {q.options.map((o, i) => (
              <button
                key={o + i}
                className={
                  "option" +
                  (picked !== null
                    ? i === q.answerIndex
                      ? " correct"
                      : i === picked
                        ? " wrong"
                        : ""
                    : "")
                }
                onClick={() => choose(i)}
                disabled={picked !== null}
              >
                {o}
              </button>
            ))}
          </div>

          {picked !== null && (
            <div className="lesson-box">
              <p>
                {picked === q.answerIndex ? "Correct!" : "Not quite."} The phrase is <b>{q.native}</b> — {q.say}
              </p>
              <p className="muted">In your language: {q.meaningInYourLanguage}</p>
              <button className="primary" onClick={next}>Next phrase →</button>
            </div>
          )}
        </>
      )}

      <audio ref={audioRef} style={{ display: "none" }} />
    </div>
  );
}

/* ---------------- 2. Complete the sentence ---------------- */

type CompleteQ = { sentence: string; answer: string; english: string; audio: string };

function CompleteGame({ language }: { language: string }) {
  const [q, setQ] = useState<CompleteQ | null>(null);
  const [status, setStatus] = useState("");
  const [recording, setRecording] = useState(false);
  const [heard, setHeard] = useState("");
  const [result, setResult] = useState<boolean | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  function play() {
    const el = audioRef.current;
    if (el && q) {
      el.src = `data:audio/wav;base64,${q.audio}`;
      el.play().catch(() => {});
    }
  }

  async function next() {
    setStatus("Writing a sentence…");
    setQ(null);
    setHeard("");
    setResult(null);
    try {
      const res = await fetch("/api/game/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "failed");
      setQ(data);
      setStatus("");
    } catch (err) {
      setStatus("Could not load a sentence: " + (err instanceof Error ? err.message : "unknown error"));
    }
  }

  useEffect(() => {
    next();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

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
        form.append("audio", blob, "audio.webm");
        form.append("language_code", language);
        setStatus("Transcribing…");
        try {
          const res = await fetch("/api/listen", { method: "POST", body: form });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error ?? "could not transcribe");
          const transcript: string = data.transcript ?? "";
          setHeard(transcript);
          const t = normalize(transcript);
          const a = normalize(q?.answer ?? "");
          const ok = !!t && !!a && (t.includes(a) || a.includes(t));
          setResult(ok);
          addScore({ activity: "complete", correct: ok ? 1 : 0, total: 1, at: Date.now() });
        } catch {
          setStatus("Could not transcribe.");
          return;
        }
        setStatus("");
      };
      mr.start();
      recorderRef.current = mr;
      setRecording(true);
    } catch {
      setStatus("Microphone permission was blocked.");
    }
  }

  return (
    <div className="game-card">
      <div className="tag">COMPLETE THE SENTENCE</div>
      <p className="muted">Hear the sentence, then speak the missing word.</p>

      {status && <div className="status">{status}</div>}

      {q && (
        <>
          <p className="phrase-native">{q.sentence}</p>
          <button className="wide" onClick={play}>
            <span>▶ Hear the sentence</span>
          </button>

          <button
            className="primary wide"
            onClick={toggleRec}
            disabled={result !== null}
          >
            <span>{recording ? "Stop and check" : "Speak the missing word"}</span>
          </button>

          {heard && <p className="muted">Heard: {heard}</p>}

          {result !== null && (
            <div className="lesson-box">
              <p>{result ? "Correct!" : "Not quite."} The missing word is <b>{q.answer}</b>.</p>
              <p className="muted">{q.english}</p>
              <button className="primary" onClick={next}>Next sentence →</button>
            </div>
          )}
        </>
      )}

      <audio ref={audioRef} style={{ display: "none" }} />
    </div>
  );
}

/* ---------------- 3. Final challenge: 2-minute conversation ---------------- */

type Turn = { role: "user" | "assistant"; content: string };

function ConversationGame({ language }: { language: string }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [seconds, setSeconds] = useState(120);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState("");
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const turnsRef = useRef<Turn[]>([]);

  function updateTurns(t: Turn[]) {
    turnsRef.current = t;
    setTurns(t);
  }

  function playAudio(audio: string) {
    const el = audioRef.current;
    if (el) {
      el.src = `data:audio/wav;base64,${audio}`;
      el.play().catch(() => {});
    }
  }

  async function ask(history: Turn[]) {
    setStatus("Thinking…");
    try {
      const res = await fetch("/api/game/conversation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language, history }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "failed");
      updateTurns([...history, { role: "assistant", content: data.reply }]);
      setStatus("");
      playAudio(data.audio);
    } catch (err) {
      setStatus("Something went wrong: " + (err instanceof Error ? err.message : "unknown error"));
    }
  }

  async function start() {
    updateTurns([]);
    setSeconds(120);
    setRunning(true);
    await ask([]);
  }

  useEffect(() => {
    if (!running) return;
    if (seconds <= 0) {
      setRunning(false);
      const spoken = turnsRef.current.filter((t) => t.role === "user").length;
      addScore({ activity: "conversation", correct: spoken, total: 6, at: Date.now() });
      return;
    }
    const id = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [running, seconds]);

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
        form.append("audio", blob, "audio.webm");
        form.append("language_code", language);
        setStatus("Transcribing…");
        try {
          const res = await fetch("/api/listen", { method: "POST", body: form });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error ?? "could not transcribe");
          const transcript: string = data.transcript ?? "";
          const history: Turn[] = [...turnsRef.current, { role: "user", content: transcript }];
          updateTurns(history);
          await ask(history);
        } catch {
          setStatus("Could not transcribe.");
        }
      };
      mr.start();
      recorderRef.current = mr;
      setRecording(true);
    } catch {
      setStatus("Microphone permission was blocked.");
    }
  }

  return (
    <div className="game-card">
      <div className="tag">FINAL CHALLENGE · TWO-MINUTE CONVERSATION</div>
      <p className="muted">Hold a two-minute conversation in the language you are learning.</p>

      {status && <div className="status">{status}</div>}

      {!running && turns.length === 0 && (
        <button className="primary wide" onClick={start}>
          <span>▶ Start the two-minute challenge</span>
        </button>
      )}

      {running && (
        <>
          <div className="timer">
            {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} left
          </div>

          <div className="chat">
            {turns.map((t, i) => (
              <div key={i} className={"bubble " + t.role}>
                {t.content}
              </div>
            ))}
          </div>

          <button className="primary wide" onClick={toggleRec}>
            <span>{recording ? "Stop and send" : "Speak your reply"}</span>
          </button>
        </>
      )}

      {!running && turns.length > 0 && (
        <div className="lesson-box">
          <p>Time&apos;s up! You took {turns.filter((t) => t.role === "user").length} turns in the conversation.</p>
          <button className="primary" onClick={start}>Try again</button>
        </div>
      )}

      <audio ref={audioRef} style={{ display: "none" }} />
    </div>
  );
}
