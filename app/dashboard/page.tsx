"use client";

import { useEffect, useState } from "react";
import { getScores, type ScoreEntry } from "@/lib/scores";

const LABELS: Record<string, string> = {
  listen: "Listen and pick",
  complete: "Complete the sentence",
  conversation: "Final challenge",
};

type PrismAnswer = {
  next: string;
  confidence: number;
  probabilities: Record<string, number>;
};

export default function DashboardPage() {
  const [scores, setScores] = useState<ScoreEntry[]>([]);
  const [answer, setAnswer] = useState<PrismAnswer | null>(null);
  const [status, setStatus] = useState("");

  async function askPrism(list: ScoreEntry[]) {
    setStatus("Asking Sarvam Prism…");
    try {
      const res = await fetch("/api/dashboard/next", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scores: list }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "failed");
      setAnswer(data);
      setStatus("");
    } catch (err) {
      setStatus("Could not ask Prism: " + (err instanceof Error ? err.message : "unknown error"));
    }
  }

  useEffect(() => {
    const list = getScores();
    setScores(list);
    if (list.length) askPrism(list);
  }, []);

  const summary = (["listen", "complete", "conversation"] as const).map((activity) => {
    const list = scores.filter((s) => s.activity === activity);
    const correct = list.reduce((n, s) => n + s.correct, 0);
    const total = list.reduce((n, s) => n + s.total, 0);
    return { activity, correct, total, pct: total ? Math.round((correct / total) * 100) : null };
  });

  return (
    <>
      <header className="topbar">
        <div className="brand">कुशलता · Kuśalatā</div>
        <nav className="navlinks">
          <a href="/">Home</a>
          <a href="/dashboard" className="active">Dashboard</a>
          <a href="/games">Interactive Games</a>
          <a href="/guidebook">The Traveller&apos;s guidebook</a>
        </nav>
        <div className="nav-right">
          <div className="avatar">A</div>
        </div>
      </header>

      <main className="wrap">
        <section className="home-col">
          <h1>Dashboard</h1>
          <p className="sub">Your game scores and what to revise next.</p>

          {scores.length === 0 && (
            <p className="note">
              No scores yet — play a game in <a href="/games">Interactive Games</a> and come back.
            </p>
          )}

          {scores.length > 0 && (
            <>
              <div className="score-grid">
                {summary.map((s) => (
                  <div className="score-card" key={s.activity}>
                    <div className="tag">{LABELS[s.activity]}</div>
                    <div className="score-value">{s.pct === null ? "—" : `${s.pct}%`}</div>
                    <div className="muted">
                      {s.total ? `${s.correct} of ${s.total} correct` : "not played yet"}
                    </div>
                  </div>
                ))}
              </div>

              <div className="divider"><span>WHAT TO REVISE NEXT</span></div>

              {status && <div className="status">{status}</div>}

              {answer && (
                <div className="skill-card while-card">
                  <h2>✦ {LABELS[answer.next] ?? answer.next}</h2>
                  <p className="muted">
                    Sarvam Prism picked this from your past scores ·{" "}
                    {Math.round((answer.confidence ?? 0) * 100)}% confident
                  </p>
                  <a className="button-link" href={`/games?game=${answer.next}`}>
                    Practise now →
                  </a>
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </>
  );
}
