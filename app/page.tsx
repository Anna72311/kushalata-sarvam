"use client";

import Nav from "@/components/Nav";
import Loading from "@/components/Loading";
import { useRef, useState } from "react";

type WhileSkill = { skill: string; why: string; fact?: string };
type Plan = {
  skill: string;
  why: string;
  fact: string;
  while?: WhileSkill | WhileSkill[];
};

const LANGUAGE = "mr-IN";

const EXAMPLES = [
  "I'm moving to Pune for a new job",
  "I'm travelling to Paris next month",
  "I'm starting my first job in Bengaluru",
];

const FEATURES = [
  {
    title: "Guidebook",
    text: "A pocket guidebook for your skill, as a Word file.",
    art: "/art-guidebook.svg",
    href: "#situation",
  },
  {
    title: "Interactive games",
    text: "Five games: listen, match, build a sentence, final challenge.",
    art: "/art-games.svg",
    href: "/games",
  },
  {
    title: "Learning plan",
    text: "A five-day plan, a few minutes each day.",
    art: "/art-plan.svg",
    href: "/plan",
  },
  {
    title: "Voice tutor",
    text: "Ask anything by voice; hear the answer read aloud.",
    art: "/art-tutor.svg",
    href: "/tutor",
  },
  {
    title: "Chant",
    text: "Turn your phrases into a chant you can repeat.",
    art: "/art-chant.svg",
    href: "/chant",
  },
  {
    title: "Audio tour",
    text: "Listen along to the words you'll hear where you're going.",
    art: "/art-tour.svg",
    href: "/tour",
  },
];

const LANGUAGES = ["मराठी", "हिन्दी", "தமிழ்", "తెలుగు", "ಕನ್ನಡ", "മലയാളം", "বাংলা", "ગુજરાતી", "ਪੰਜਾਬੀ", "ଓଡ଼ିଆ"];

const SARVAM_MODELS = ["Sarvam 105B", "Translate", "Bulbul v4", "Saaras v4", "Prism", "Mayura", "Document AI"];

export default function Home() {
  const [situation, setSituation] = useState("I'm moving to Pune in March for a new job");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [status, setStatus] = useState("");
  const [docStatus, setDocStatus] = useState("");
  const [pdfStatus, setPdfStatus] = useState("");
  const [pdfNote, setPdfNote] = useState("");
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const whileList: WhileSkill[] = !plan?.while
    ? []
    : Array.isArray(plan.while)
      ? plan.while
      : [plan.while];

  async function getSkill(text?: string) {
    const ask = (text ?? situation).trim();
    if (!ask) return;
    if (text) setSituation(text);
    setStatus("Thinking…");
    setPlan(null);
    try {
      const res = await fetch("/api/skill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ situation: ask, language: LANGUAGE }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setPlan(data);
      try {
        localStorage.setItem("kushalata_skill", data.skill ?? "");
      } catch {
        // storage blocked — ignore
      }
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

  async function parsePdf(file: File) {
    setPdfStatus("Reading your PDF with Sarvam Vision…");
    setPdfNote("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("language", "en-IN");
      const res = await fetch("/api/document", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "failed");
      setPlan(data);
      try {
        localStorage.setItem("kushalata_skill", data.skill ?? "");
      } catch {
        // storage blocked — ignore
      }
      setPdfStatus("");
      setPdfNote(`Recommended from your PDF: ${data.skill}. See “Your 2026 skill” above.`);
    } catch (err) {
      setPdfStatus("Could not read the PDF: " + (err instanceof Error ? err.message : "unknown error"));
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
          <div className="hero">
            <div className="hero-text">
              <div className="hero-kicker">कुशलता · Kuśalatā — Learn a New Skill</div>
              <h1 className="hero-title">
                Tell us what&apos;s changing.
                <br />
                <span>Learn the skill for it.</span>
              </h1>
              <p className="sub">
                A move, a new job, a trip. One sentence is enough — Kuśalatā picks the skill, writes your
                guidebook and fills your practice plan.
              </p>
            </div>
            <img
              className="hero-img"
              src="/hero-illustration.svg"
              alt="An open book with a light bulb growing out of it like a plant"
            />
          </div>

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
            <button className="primary" onClick={() => getSkill()} disabled={status === "Thinking…"}>
              Show me →
            </button>
          </div>

          <div className="chip-row">
            {EXAMPLES.map((e) => (
              <button key={e} className="chip" onClick={() => getSkill(e)} disabled={status === "Thinking…"}>
                {e}
              </button>
            ))}
          </div>

          {status === "Thinking…" ? <Loading text="Finding your skill…" /> : <div className="status">{status}</div>}

          <ol className="steps-strip">
            <li>
              <span className="steps-num">1</span>
              <div>
                <b>Say it</b>
                <span>One sentence about what&apos;s changing.</span>
              </div>
            </li>
            <li>
              <span className="steps-num">2</span>
              <div>
                <b>Get your skill</b>
                <span>Kuśalatā picks one skill and why it fits.</span>
              </div>
            </li>
            <li>
              <span className="steps-num">3</span>
              <div>
                <b>Practise</b>
                <span>Guidebook, games, plan and chants.</span>
              </div>
            </li>
          </ol>

          <div className="divider"><span>WHAT YOU GET</span></div>
          <div className="feature-grid">
            {FEATURES.map((f) => (
              <a className="feature-card" key={f.title} href={f.href}>
                <img src={f.art} alt="" />
                <b>{f.title}</b>
                <span>{f.text}</span>
              </a>
            ))}
          </div>

          <div className="divider"><span>SEE A RESULT FIRST</span></div>
          <div className="skill-card">
            <h2>◎ Marathi for everyday life in Pune</h2>
            <p>
              <b>Why:</b> You&apos;re moving to Pune for a new job — Marathi gets you through the market, the
              bus and the first week at work.
            </p>
          </div>
          <div className="fact-card">
            <div className="tag">DID YOU KNOW</div>
            <p>Marathi is written in Devanagari, the same script as Hindi — so the letters you learn carry over.</p>
          </div>

          <div className="divider"><span>TEN LANGUAGES</span></div>
          <div className="lang-strip">
            {LANGUAGES.map((l) => (
              <span className="lang-chip" key={l}>
                {l}
              </span>
            ))}
          </div>

          <div className="divider"><span>BUILT ON SARVAM</span></div>
          <div className="sarvam-band">
            {SARVAM_MODELS.map((m) => (
              <span key={m}>{m}</span>
            ))}
          </div>

          <div className="divider"><span>YOUR PROGRESS</span></div>
          <div className="skill-card progress-card">
            <div>
              <h2 style={{ marginBottom: 6 }}>Come back to your scores</h2>
              <p>Your game scores are saved in this browser — open the dashboard to see what to revise next.</p>
            </div>
            <a className="button-link" href="/dashboard">
              Open dashboard →
            </a>
          </div>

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
                <a className="button-link" href="/plan" style={{ marginLeft: 10 }}>
                  Make a learning plan →
                </a>
              </div>
            </>
          )}

          <div className="divider"><span>HAVE A COURSE PDF?</span></div>

          <div className="skill-card">
            <h2>Upload a PDF — Kuśalatā recommends a skill from it</h2>
            <p className="muted">
              Drop a chapter, worksheet or your notes. Sarvam Vision (Document AI) reads it, then
              Sarvam 105B recommends the skill to learn from it.
            </p>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) parsePdf(f);
              }}
            />
            {pdfStatus === "Reading your PDF with Sarvam Vision…" ? (
              <Loading text="Reading your PDF…" />
            ) : (
              pdfStatus && <p className="muted">{pdfStatus}</p>
            )}
            {pdfNote && <p className="muted">{pdfNote}</p>}
          </div>
        </section>
      </main>
    </>
  );
}
