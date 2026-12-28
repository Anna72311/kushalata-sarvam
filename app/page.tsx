"use client";

import Nav from "@/components/Nav";
import { useRef, useState } from "react";

type WhileSkill = { skill: string; why: string; fact?: string };
type Plan = {
  skill: string;
  why: string;
  fact: string;
  while?: WhileSkill | WhileSkill[];
};

const LANGUAGE = "mr-IN";

export default function Home() {
  const [situation, setSituation] = useState("I'm moving to Pune in March for a new job");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [status, setStatus] = useState("");
  const [docStatus, setDocStatus] = useState("");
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

  async function downloadGuidebook() {
    if (!plan) return;
    setDocStatus("Making your guidebook…");
    try {
      const res = await fetch("/api/guidebook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skill: plan.skill, situation }),
      });
      if (!res.ok) throw new Error(await res.text());
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `kushalata-guidebook-${plan.skill.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDocStatus("");
    } catch (err) {
      setDocStatus("Could not make the guidebook: " + (err instanceof Error ? err.message : "unknown error"));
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
      <Nav active="/" />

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

              <div className="divider"><span>TAKE IT WITH YOU</span></div>

              <div className="skill-card">
                <h2>Your guidebook for {plan.skill}</h2>
                <p>
                  Get a pocket guidebook for your skill as a Word document — read it offline, print it,
                  or share it.
                </p>
                <button className="primary" onClick={downloadGuidebook} disabled={docStatus === "Making your guidebook…"}>
                  {docStatus === "Making your guidebook…" ? "Making your guidebook…" : "Download guidebook (.docx)"}
                </button>
                {docStatus && docStatus !== "Making your guidebook…" && <p className="muted">{docStatus}</p>}
              </div>
            </>
          )}
        </section>
      </main>
    </>
  );
}
