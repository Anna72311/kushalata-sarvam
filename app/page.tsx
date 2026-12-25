"use client";

import { useRef, useState } from "react";

type Day = { title: string; summary: string };
type Plan = {
  skill: string;
  why: string;
  fact: string;
  lesson: string;
  days: Day[];
  lessonInYourLanguage: string;
  audio: string; // base64 WAV from Bulbul
};
type Chant = { lines: string[]; linesInYourLanguage: string; audio: string };
type DayLesson = { lessonInYourLanguage: string; audio: string };

const LANGUAGES = [
  { code: "hi-IN", label: "Hindi" },
  { code: "mr-IN", label: "Marathi" },
  { code: "bn-IN", label: "Bengali" },
  { code: "ta-IN", label: "Tamil" },
  { code: "te-IN", label: "Telugu" },
  { code: "kn-IN", label: "Kannada" },
  { code: "ml-IN", label: "Malayalam" },
  { code: "gu-IN", label: "Gujarati" },
  { code: "pa-IN", label: "Punjabi" },
  { code: "od-IN", label: "Odia" },
  { code: "en-IN", label: "English" },
];

export default function Home() {
  const [situation, setSituation] = useState("I'm moving to Pune in March for a new job");
  const [language, setLanguage] = useState("mr-IN");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [status, setStatus] = useState("");
  const [day, setDay] = useState(0);
  const [lessonOpen, setLessonOpen] = useState(false);
  const [dayLessons, setDayLessons] = useState<Record<number, DayLesson>>({});
  const [dayLoading, setDayLoading] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [chant, setChant] = useState<Chant | null>(null);
  const [chantStatus, setChantStatus] = useState("");
  const [recording, setRecording] = useState<null | "situation" | "answer">(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const langLabel = LANGUAGES.find((l) => l.code === language)?.label ?? "your language";

  async function getSkill() {
    setStatus("Thinking…");
    setPlan(null);
    setTranscript("");
    setChant(null);
    setLessonOpen(false);
    setDay(0);
    setDayLessons({});
    try {
      const res = await fetch("/api/skill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ situation, language }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setPlan(data);
      setDayLessons({ 0: { lessonInYourLanguage: data.lessonInYourLanguage, audio: data.audio } });
      setStatus("");
    } catch (err) {
      setStatus("Something went wrong: " + (err instanceof Error ? err.message : "unknown error"));
    }
  }

  async function openLesson(i: number) {
    if (!plan) return;
    setDay(i);
    setLessonOpen(true);
    if (dayLessons[i] || dayLoading) return;
    setDayLoading(true);
    try {
      const res = await fetch("/api/day", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skill: plan.skill,
          day: i + 1,
          title: plan.days[i]?.title,
          summary: plan.days[i]?.summary,
          language,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data: DayLesson = await res.json();
      setDayLessons((m) => ({ ...m, [i]: data }));
    } catch (err) {
      setStatus("Could not load this day's lesson: " + (err instanceof Error ? err.message : "unknown error"));
    } finally {
      setDayLoading(false);
    }
  }

  async function makeChant() {
    if (!plan) return;
    setChantStatus("Writing your chant…");
    setChant(null);
    try {
      const res = await fetch("/api/chant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skill: plan.skill, language }),
      });
      if (!res.ok) throw new Error(await res.text());
      setChant(await res.json());
      setChantStatus("");
    } catch (err) {
      setChantStatus("Could not make a chant: " + (err instanceof Error ? err.message : "unknown error"));
    }
  }

  async function startRec(target: "situation" | "answer") {
    if (recording) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => chunksRef.current.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(null);
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const form = new FormData();
        form.append("audio", blob, "audio.webm");
        form.append("language_code", target === "situation" ? "en-IN" : language);
        setStatus("Transcribing…");
        try {
          const res = await fetch("/api/listen", { method: "POST", body: form });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error ?? "could not transcribe");
          if (target === "situation") setSituation(data.transcript);
          else setTranscript(data.transcript);
        } catch {
          setStatus("Could not transcribe.");
        }
        setStatus("");
      };
      mr.start();
      recorderRef.current = mr;
      setRecording(target);
    } catch {
      setStatus("Microphone permission was blocked.");
    }
  }

  function stopRec() {
    recorderRef.current?.stop();
  }

  return (
    <>
      <header className="topbar">
        <div className="brand">कुशलता · Kuśalatā</div>
        <nav className="navlinks">
          <a href="#home" className="active">Home</a>
          <a href="#dashboard">Dashboard</a>
          <a href="#games">Interactive Games</a>
        </nav>
        <div className="nav-right">
          <select
            aria-label="Teach me in"
            className="lang-select"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
          <div className="avatar">A</div>
        </div>
      </header>

      <main className="wrap">
        <div className="grid">
          <section>
            <h1>What&apos;s changing in 2026?</h1>
            <p className="sub">A move, a new job, a trip. One sentence is enough.</p>

            <div className="prompt-row">
              <input
                id="situation"
                value={situation}
                onChange={(e) => setSituation(e.target.value)}
                placeholder="I'm moving to Pune in March for a new job"
              />
              <button onClick={() => (recording === "situation" ? stopRec() : startRec("situation"))}>
                {recording === "situation" ? "Stop" : "Speak it"}
              </button>
              <button className="primary" onClick={getSkill} disabled={status === "Thinking…"}>
                Show me →
              </button>
            </div>

            <div className="status">{status}</div>

            {plan && (
              <>
                <div className="divider"><span>YOUR 2026 SKILL</span></div>

                <div className="skill-card">
                  <h2>◎ {plan.skill}</h2>
                  <p><b>Why:</b> {plan.why}</p>
                  <div className="progress-row">
                    <div className="bar">
                      <div style={{ width: `${((day + 1) / Math.max(plan.days.length, 1)) * 100}%` }} />
                    </div>
                    <span className="muted">Day {day + 1} of {plan.days.length}</span>
                  </div>
                </div>

                <div className="fact-card">
                  <div className="tag">DID YOU KNOW</div>
                  <p>{plan.fact}</p>
                </div>
              </>
            )}
          </section>

          {plan && (
            <aside>
              <div className="plan-head">
                <span className="tag">YOUR 5-DAY PLAN</span>
                <span className="muted">10 min a day</span>
              </div>

              <div className="day-tabs">
                {plan.days.map((d, i) => (
                  <button
                    key={i}
                    className={i === day ? "active" : ""}
                    onClick={() => { setDay(i); setLessonOpen(false); }}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>

              <div className="plan-card">
                <div className="tag">Today · {plan.days[day]?.title}</div>
                <p>{plan.days[day]?.summary}</p>

                <button className="primary wide" onClick={() => openLesson(day)} disabled={dayLoading}>
                  <span>▶ Start lesson {day + 1}</span>
                  <span className="on-primary">in {langLabel}</span>
                </button>

                {lessonOpen && (
                  <div className="lesson-box">
                    {dayLessons[day] ? (
                      <>
                        <p>{dayLessons[day].lessonInYourLanguage}</p>
                        <audio controls src={`data:audio/wav;base64,${dayLessons[day].audio}`} style={{ width: "100%" }} />
                        <button onClick={() => (recording === "answer" ? stopRec() : startRec("answer"))}>
                          {recording === "answer" ? "Stop and transcribe" : "Say it back"}
                        </button>
                        {transcript && <p>Heard: {transcript}</p>}
                      </>
                    ) : (
                      <p className="muted">Writing day {day + 1}…</p>
                    )}
                  </div>
                )}

                <button className="wide" onClick={makeChant} disabled={chantStatus === "Writing your chant…"}>
                  <span>♫ Make it a chant</span>
                  <span className="muted">10 sec</span>
                </button>

                {chantStatus && <div className="status">{chantStatus}</div>}

                {chant && (
                  <div className="lesson-box">
                    <p>{chant.linesInYourLanguage}</p>
                    <audio controls src={`data:audio/wav;base64,${chant.audio}`} style={{ width: "100%" }} />
                  </div>
                )}

              </div>
            </aside>
          )}
        </div>
      </main>
    </>
  );
}
