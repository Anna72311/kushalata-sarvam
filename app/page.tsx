"use client";

import { useRef, useState } from "react";

type Plan = {
  skill: string;
  why: string;
  fact: string;
  lesson: string;
  lessonInYourLanguage: string;
  audio: string; // base64 WAV from Bulbul
};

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
  const [transcript, setTranscript] = useState("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  async function getSkill() {
    setStatus("Thinking…");
    setPlan(null);
    setTranscript("");
    try {
      const res = await fetch("/api/skill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ situation, language }),
      });
      if (!res.ok) throw new Error(await res.text());
      setPlan(await res.json());
      setStatus("");
    } catch (err) {
      setStatus("Something went wrong: " + (err instanceof Error ? err.message : "unknown error"));
    }
  }

  async function toggleRecording() {
    const rec = recorderRef.current;
    if (rec && rec.state === "recording") {
      rec.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      chunksRef.current = [];
      mediaRecorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const form = new FormData();
        form.append("audio", blob, "answer.webm");
        form.append("language_code", language);
        setStatus("Transcribing…");
        try {
          const res = await fetch("/api/listen", { method: "POST", body: form });
          const data = await res.json();
          setTranscript(res.ok ? data.transcript : "Could not transcribe: " + data.error);
        } catch (err) {
          setTranscript("Could not transcribe.");
        }
        setStatus("");
      };
      mediaRecorder.start();
      recorderRef.current = mediaRecorder;
      setStatus("Recording… tap again to stop");
    } catch {
      setStatus("Microphone permission was blocked.");
    }
  }

  return (
    <main>
      <h1>कुशलता · Kuśalatā</h1>
      <p className="sub">What&apos;s changing in 2026? One sentence is enough.</p>

      <label htmlFor="situation">Your situation</label>
      <input
        id="situation"
        value={situation}
        onChange={(e) => setSituation(e.target.value)}
        placeholder="I'm moving to Pune in March for a new job"
      />

      <label htmlFor="language">Teach me in</label>
      <select id="language" value={language} onChange={(e) => setLanguage(e.target.value)}>
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
          </option>
        ))}
      </select>

      <button className="primary" onClick={getSkill} disabled={status === "Thinking…"}>
        Show me my skill
      </button>

      <div className="status">{status}</div>

      {plan && (
        <>
          <div className="card">
            <div className="tag">YOUR 2026 SKILL</div>
            <h2>{plan.skill}</h2>
            <p>{plan.why}</p>
            <p className="tag">DID YOU KNOW</p>
            <p>{plan.fact}</p>
          </div>

          <div className="card">
            <div className="tag">FIRST LESSON</div>
            <p>{plan.lessonInYourLanguage}</p>
            <audio controls src={`data:audio/wav;base64,${plan.audio}`} style={{ width: "100%" }} />
          </div>

          <div className="card">
            <div className="tag">SAY IT BACK</div>
            <p>Tap the button, say the phrase out loud, tap again. Saaras writes down what it heard.</p>
            <button onClick={toggleRecording}>
              {recorderRef.current?.state === "recording" ? "Stop and transcribe" : "Start recording"}
            </button>
            {transcript && <p style={{ marginTop: 12 }}>Heard: {transcript}</p>}
          </div>
        </>
      )}
    </main>
  );
}
