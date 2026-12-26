"use client";

import { useRef, useState } from "react";

type WhileSkill = { skill: string; why: string; fact?: string };
type Plan = {
  skill: string;
  why: string;
  fact: string;
  days?: { title: string; summary: string }[];
  while?: WhileSkill | WhileSkill[];
};

const LANGUAGE = "mr-IN";

export default function Home() {
  const [situation, setSituation] = useState("I'm moving to Pune in March for a new job");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [status, setStatus] = useState("");
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const whileList: WhileSkill[] = !plan?.while
    ? []
    : Array.isArray(plan.while)
      ? plan.while
      : [plan.while];

  async function getSkill() {
    setStatus("Thinking…");
    setPlan(null);
    try {
      const res = await fetch("/api/skill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ situation, language: LANGUAGE }),
      });
      if (!res.ok) throw new Error(await res.text());
      setPlan(await res.json());
      setStatus("");
    } catch (err) {
      setStatus("Something went wrong: " + (err instanceof Error ? err.message : "unknown error"));
    }
  }

  async function startRec() {
    if (recording) return;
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
        form.append("language_code", "en-IN");
        setStatus("Transcribing…");
        try {
          const res = await fetch("/api/listen", { method: "POST", body: form });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error ?? "could not transcribe");
          setSituation(data.transcript);
        } catch {
          setStatus("Could not transcribe.");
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

  function stopRec() {
    recorderRef.current?.stop();
  }

  return (
    <>
      <header className="topbar">
        <div className="brand">कुशलता · Kuśalatā</div>
        <nav className="navlinks">
          <a href="/" className="active">Home</a>
          <a href="/dashboard">Dashboard</a>
          <a href="/games">Interactive Games</a>
          <a href="/guidebook">The Traveller&apos;s guidebook</a>
        </nav>
        <div className="nav-right">
          <div className="avatar">A</div>
        </div>
      </header>

      <main className="wrap">
        <section className="home-col">
          <h1>What&apos;s changing in 2026?</h1>
          <p className="sub">A move, a new job, a trip. One sentence is enough.</p>

          <div className="prompt-row">
            <input
              id="situation"
              value={situation}
              onChange={(e) => setSituation(e.target.value)}
              placeholder="I'm moving to Pune in March for a new job"
            />
            <button onClick={() => (recording ? stopRec() : startRec())}>
              {recording ? "Stop" : "Speak it"}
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
                    <div style={{ width: `${100 / Math.max(plan.days?.length || 5, 1)}%` }} />
                  </div>
                  <span className="muted">Day 1 of {plan.days?.length || 5}</span>
                </div>
              </div>

              <div className="fact-card">
                <div className="tag">DID YOU KNOW</div>
                <p>{plan.fact}</p>
              </div>

              {whileList.length > 0 && (
                <>
                  <div className="divider"><span>WHILE YOU&apos;RE THERE</span></div>
                  {whileList.map((w, i) => (
                    <div className="skill-card while-card" key={w.skill + i}>
                      <h2>✦ {w.skill}</h2>
                      <p><b>Why:</b> {w.why}</p>
                      {w.fact && <p className="muted">{w.fact}</p>}
                    </div>
                  ))}
                </>
              )}
            </>
          )}
        </section>
      </main>
    </>
  );
}
