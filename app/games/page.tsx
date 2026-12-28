"use client";

import Nav from "@/components/Nav";
import Loading from "@/components/Loading";
import { useEffect, useRef, useState } from "react";
import guidebook from "@/data/guidebook.json";
import { addScore } from "@/lib/scores";

const LANGS = guidebook.languages.map((l) => ({ code: l.code, label: l.label }));

type GameId = "listen" | "complete" | "match" | "scramble" | "conversation";
const GAMES: { id: GameId; label: string; desc: string; models: string }[] = [
  { id: "listen", label: "Listen and pick", desc: "Hear a phrase, choose its meaning", models: "Bulbul + Mayura" },
  { id: "complete", label: "Complete the sentence", desc: "Speak the missing word", models: "105B + Saaras + Bulbul" },
  { id: "match", label: "Match the pairs", desc: "Join a phrase to its meaning", models: "Guidebook phrases" },
  { id: "scramble", label: "Build the sentence", desc: "Tap the words in the right order", models: "Guidebook phrases" },
  { id: "conversation", label: "Final challenge", desc: "A two-minute conversation", models: "105B Conversations + Saaras + Bulbul" },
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
    if (g === "listen" || g === "complete" || g === "match" || g === "scramble" || g === "conversation") setGame(g);
  }, []);

  return (
    <>
      <Nav active="/games" />

      <main className="wrap">
        <section className="home-col">
          <img
            className="illustration"
            src="/listening-illustration.png"
            alt="A learner with headphones listening to phrases"
          />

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

          <div className="game-picker">
            {GAMES.map((g) => (
              <button
                key={g.id}
                className={"game-pick" + (g.id === game ? " active" : "")}
                onClick={() => setGame(g.id)}
              >
                <span className="game-pick-title">{g.label}</span>
                <span className="game-pick-desc">{g.desc}</span>
              </button>
            ))}
          </div>

          {game === "listen" && <ListenGame language={language} />}
          {game === "complete" && <CompleteGame language={language} />}
          {game === "match" && <MatchGame language={language} />}
          {game === "scramble" && <ScrambleGame language={language} />}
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

      {status === "Loading a phrase…" || status === "Writing a sentence…" ? <Loading text={status} /> : status && <div className="status">{status}</div>}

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

      {status === "Loading a phrase…" || status === "Writing a sentence…" ? <Loading text={status} /> : status && <div className="status">{status}</div>}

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

      {status === "Loading a phrase…" || status === "Writing a sentence…" ? <Loading text={status} /> : status && <div className="status">{status}</div>}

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


/* ---------------- 4. Match the pairs ---------------- */

type Phrase = { en: string; native: string; say: string; speak: string };

function phrasesFor(code: string): Phrase[] {
  const lang = guidebook.languages.find((l) => l.code === code);
  if (!lang) return [];
  return lang.sections.flatMap((s) => s.phrases) as Phrase[];
}

function pickRandom<T>(arr: T[], n: number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

function MatchGame({ language }: { language: string }) {
  const [left, setLeft] = useState<Phrase[]>([]);
  const [right, setRight] = useState<Phrase[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  function start() {
    const all = phrasesFor(language);
    if (all.length < 4) {
      setStatus("Not enough phrases for this language yet.");
      return;
    }
    const chosen = pickRandom(all, 4);
    setLeft(pickRandom(chosen, 4));
    setRight(pickRandom(chosen, 4));
    setSelected(null);
    setMatched([]);
    setWrong(null);
    setStatus("");
  }

  useEffect(() => {
    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  function tapLeft(en: string) {
    if (matched.includes(en)) return;
    setSelected(en);
    setWrong(null);
  }

  function tapRight(en: string) {
    if (matched.includes(en) || !selected) return;
    if (en === selected) {
      const next = [...matched, en];
      setMatched(next);
      setSelected(null);
      if (next.length === 4) addScore({ activity: "match", correct: 1, total: 1, at: Date.now() });
    } else {
      setWrong(en);
      setTimeout(() => setWrong(null), 700);
    }
  }

  return (
    <div className="game-card">
      <div className="tag">MATCH THE PAIRS</div>
      <p className="muted">
        Tap a phrase on the left, then its meaning on the right. Match all four.
      </p>

      {status === "Loading a phrase…" || status === "Writing a sentence…" ? <Loading text={status} /> : status && <div className="status">{status}</div>}

      {left.length > 0 && (
        <>
          <div className="options">
            {left.map((p) => (
              <button
                key={"l-" + p.en}
                className={
                  "option" +
                  (matched.includes(p.en) ? " correct" : selected === p.en ? " selected" : "")
                }
                onClick={() => tapLeft(p.en)}
                disabled={matched.includes(p.en)}
              >
                {p.native || p.en}
              </button>
            ))}
          </div>

          <div className="options">
            {right.map((p) => (
              <button
                key={"r-" + p.en}
                className={
                  "option" +
                  (matched.includes(p.en) ? " correct" : wrong === p.en ? " wrong" : "")
                }
                onClick={() => tapRight(p.en)}
                disabled={matched.includes(p.en)}
              >
                {p.en}
              </button>
            ))}
          </div>

          {matched.length === 4 && (
            <div className="lesson-box">
              <p>All four matched!</p>
              <button className="primary" onClick={start}>
                Play again
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ---------------- 5. Build the sentence ---------------- */

function ScrambleGame({ language }: { language: string }) {
  const [phrase, setPhrase] = useState<Phrase | null>(null);
  const [pool, setPool] = useState<string[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState<boolean | null>(null);
  const [status, setStatus] = useState("");

  function start() {
    const all = phrasesFor(language).filter((p) => {
      const n = p.native.trim().split(/\s+/).length;
      return n >= 3 && n <= 9;
    });
    if (!all.length) {
      setStatus("No sentence available for this language yet.");
      return;
    }
    const p = all[Math.floor(Math.random() * all.length)];
    const words = p.native.trim().split(/\s+/);
    setPhrase(p);
    setPool(pickRandom(words, words.length));
    setPicked([]);
    setChecked(null);
    setStatus("");
  }

  useEffect(() => {
    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  function tapWord(i: number) {
    if (checked !== null || picked.includes(i)) return;
    setPicked((prev) => [...prev, i]);
  }

  function undo() {
    if (checked !== null) return;
    setPicked((prev) => prev.slice(0, -1));
  }

  function check() {
    if (!phrase) return;
    const attempt = picked.map((i) => pool[i]).join(" ");
    const ok = normalize(attempt) === normalize(phrase.native);
    setChecked(ok);
    addScore({ activity: "scramble", correct: ok ? 1 : 0, total: 1, at: Date.now() });
  }

  return (
    <div className="game-card">
      <div className="tag">BUILD THE SENTENCE</div>
      <p className="muted">Tap the words in the right order to say this in the language you are learning.</p>

      {status === "Loading a phrase…" || status === "Writing a sentence…" ? <Loading text={status} /> : status && <div className="status">{status}</div>}

      {phrase && (
        <>
          <p className="phrase-en">{phrase.en}</p>

          <div className="word-chips">
            {picked.map((i, pos) => (
              <button key={"p-" + i} className="chip" onClick={undo}>
                {pool[i]}
                {pos === picked.length - 1 ? " ×" : ""}
              </button>
            ))}
            {picked.length === 0 && <span className="muted">Tap the words below…</span>}
          </div>

          <div className="word-chips">
            {pool.map((w, i) => (
              <button
                key={"w-" + i}
                className="chip"
                onClick={() => tapWord(i)}
                disabled={picked.includes(i) || checked !== null}
              >
                {w}
              </button>
            ))}
          </div>

          {checked === null && (
            <button className="primary" onClick={check} disabled={picked.length === 0}>
              Check
            </button>
          )}

          {checked !== null && (
            <div className="lesson-box">
              <p>{checked ? "Correct!" : "Not quite."} The sentence is <b>{phrase.native}</b>.</p>
              <button className="primary" onClick={start}>
                Next sentence →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
