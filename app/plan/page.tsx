"use client";

import { useEffect, useMemo, useState } from "react";
import Nav from "@/components/Nav";
import Loading from "@/components/Loading";
import Roadmap, { type Milestone } from "@/components/Roadmap";

type Plan = { title: string; milestones: Milestone[] };
type Session = { date: string; index: number; milestone: number };

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function buildSessions(start: Date, weeks: number, daysPerWeek: number, milestoneCount = 5): Session[] {
  const study =
    daysPerWeek >= 7 ? [0, 1, 2, 3, 4, 5, 6] : daysPerWeek >= 5 ? [1, 2, 3, 4, 5] : [1, 3, 5];
  const total = weeks * daysPerWeek;
  const sessions: Session[] = [];
  const d = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  let guard = 0;
  while (sessions.length < total && guard < 500) {
    guard++;
    if (study.includes(d.getDay())) {
      sessions.push({
        date: ymd(d),
        index: sessions.length,
        milestone: Math.min(milestoneCount - 1, Math.floor((sessions.length * milestoneCount) / total)),
      });
    }
    d.setDate(d.getDate() + 1);
  }
  return sessions;
}

export default function PlanPage() {
  const [skill, setSkill] = useState("");
  const [minutes, setMinutes] = useState(30);
  const [daysPerWeek, setDaysPerWeek] = useState(5);
  const [weeks, setWeeks] = useState(4);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [status, setStatus] = useState("");
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [monthOffset, setMonthOffset] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [remDate, setRemDate] = useState("");
  const [remTime, setRemTime] = useState("08:00");
  const [remStatus, setRemStatus] = useState("");

  useEffect(() => {
    try {
      const s = localStorage.getItem("kushalata_skill");
      if (s) setSkill(s);
      const d = localStorage.getItem("kushalata_plan_done");
      if (d) setDone(JSON.parse(d));
    } catch {
      // storage blocked — ignore
    }
  }, []);

  const sessions = useMemo(
    () =>
      plan ? buildSessions(new Date(), weeks, daysPerWeek, Math.max(1, plan.milestones.length)) : [],
    [plan, weeks, daysPerWeek],
  );

  async function makePlan() {
    const s = skill.trim();
    if (!s) {
      setStatus("Tell us the skill you want to learn.");
      return;
    }
    setStatus("Making your plan…");
    setPlan(null);
    setSelected(null);
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skill: s, minutes, daysPerWeek, weeks }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "failed");
      setPlan(data);
      setStatus("");
      setMonthOffset(0);
    } catch (err) {
      setStatus("Could not make the plan: " + (err instanceof Error ? err.message : "unknown error"));
    }
  }

  const today = ymd(new Date());
  const base = new Date();
  base.setDate(1);
  base.setMonth(base.getMonth() + monthOffset);
  const year = base.getFullYear();
  const month = base.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startWeekday = (new Date(year, month, 1).getDay() + 6) % 7;

  const sessionByDate = new Map(sessions.map((s) => [s.date, s]));
  const cells: (string | null)[] = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(ymd(new Date(year, month, d)));

  const sel = selected ? sessionByDate.get(selected) : undefined;
  const selMilestone = sel && plan ? plan.milestones[sel.milestone] : null;
  const doneCount = sessions.filter((s) => done[s.date]).length;

  useEffect(() => {
    if (!plan || remDate) return;
    const next = sessions.find((s) => !done[s.date]) ?? sessions[0];
    if (next) setRemDate(next.date);
  }, [plan, sessions, done, remDate]);

  async function setReminder() {
    if (!plan) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setRemStatus("Type your email first.");
      return;
    }
    if (!remDate) {
      setRemStatus("Pick a date for the reminder.");
      return;
    }
    setRemStatus("Sending…");
    try {
      const res = await fetch("/api/reminder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          skill: skill.trim() || plan.title,
          date: remDate,
          time: remTime,
          title: `Kuśalatā: practise ${skill.trim() || plan.title}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRemStatus(data.error ?? "Could not send the reminder.");
        return;
      }
      setRemStatus("Reminder sent — check your inbox for the calendar invite.");
    } catch (err) {
      setRemStatus("Could not send: " + (err instanceof Error ? err.message : "unknown error"));
    }
  }

  function toggleDone(date: string) {
    setDone((prev) => {
      const next = { ...prev, [date]: !prev[date] };
      try {
        localStorage.setItem("kushalata_plan_done", JSON.stringify(next));
      } catch {
        // storage blocked — ignore
      }
      return next;
    });
  }

  const reminderTitle = `Kuśalatā: practise ${skill.trim() || plan?.title || "your skill"}`;
  const mailtoHref = `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(
    reminderTitle,
  )}&body=${encodeURIComponent(
    `Reminder: ${reminderTitle} on ${remDate} at ${remTime}.\n\nOpen your Kuśalatā learning plan to continue.`,
  )}`;

  return (
    <>
      <Nav active="/plan" />

      <main className="wrap">
        <section className="home-col">
          <img
            className="illustration banner"
            src="/learning-plan.jpg"
            alt="Learning plan: a step-by-step roadmap to learning"
          />

          <h1>Learning plan</h1>
          <p className="sub">
            Tell us the skill and the time you have. Kuśalatā makes a five-step plan and fills your
            calendar with study days.
          </p>

          <div className="prompt-row">
            <input
              id="plan-skill"
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") makePlan();
              }}
              placeholder="e.g. Conversational Marathi"
            />
            <button className="primary" onClick={makePlan} disabled={status === "Making your plan…"}>
              {status === "Making your plan…" ? "Making…" : "Make my plan →"}
            </button>
          </div>

          <div className="schedule-row">
            <label>
              Minutes a day
              <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
                {[15, 30, 45, 60].map((m) => (
                  <option key={m} value={m}>
                    {m} min
                  </option>
                ))}
              </select>
            </label>
            <label>
              Days a week
              <select value={daysPerWeek} onChange={(e) => setDaysPerWeek(Number(e.target.value))}>
                {[3, 5, 7].map((d) => (
                  <option key={d} value={d}>
                    {d} days
                  </option>
                ))}
              </select>
            </label>
            <label>
              Weeks
              <select value={weeks} onChange={(e) => setWeeks(Number(e.target.value))}>
                {[2, 3, 4, 6, 8].map((w) => (
                  <option key={w} value={w}>
                    {w} weeks
                  </option>
                ))}
              </select>
            </label>
          </div>

          {status === "Making your plan…" ? <Loading text="Building your roadmap…" /> : status && <div className="status">{status}</div>}

          {plan && (
            <>
              <div className="divider">
                <span>YOUR FIVE-STEP ROADMAP</span>
              </div>
              <p className="plan-title">{plan.title}</p>

              <Roadmap milestones={plan.milestones} />

              <div className="divider">
                <span>YOUR CALENDAR</span>
              </div>

              <div className="progress-row">
                <div className="bar">
                  <div style={{ width: `${sessions.length ? (doneCount / sessions.length) * 100 : 0}%` }} />
                </div>
                <span className="muted">
                  {doneCount} of {sessions.length} sessions done · {minutes} min a day
                </span>
              </div>

              <div className="calendar">
                <div className="cal-head">
                  <button onClick={() => setMonthOffset((m) => m - 1)} aria-label="Previous month">
                    ←
                  </button>
                  <div className="cal-month">
                    {MONTHS[month]} {year}
                  </div>
                  <button onClick={() => setMonthOffset((m) => m + 1)} aria-label="Next month">
                    →
                  </button>
                </div>

                <div className="cal-grid">
                  {WEEKDAYS.map((w) => (
                    <div key={w} className="cal-wd">
                      {w}
                    </div>
                  ))}
                  {cells.map((date, i) => {
                    if (!date) return <div key={"e" + i} className="cal-day empty" />;
                    const s = sessionByDate.get(date);
                    const cls =
                      "cal-day" +
                      (s ? " study" : "") +
                      (done[date] ? " done" : "") +
                      (date === today ? " today" : "") +
                      (date === selected ? " selected" : "");
                    return (
                      <button
                        key={date}
                        className={cls}
                        disabled={!s}
                        onClick={() => s && setSelected(date)}
                        title={s ? `Session ${s.index + 1} · ${plan.milestones[s.milestone]?.title ?? ""}` : undefined}
                      >
                        {Number(date.slice(-2))}
                      </button>
                    );
                  })}
                </div>
              </div>

              {sel && selMilestone && (
                <div className="skill-card while-card" style={{ marginTop: 14 }}>
                  <div className="tag">
                    SESSION {sel.index + 1} · {selected}
                  </div>
                  <h2>
                    {String(sel.milestone + 1).padStart(2, "0")} · {selMilestone.title}
                  </h2>
                  <ul className="plan-points">
                    {selMilestone.points.map((p, j) => (
                      <li key={j}>{p}</li>
                    ))}
                  </ul>
                  <button
                    className={done[sel.date] ? "" : "primary"}
                    onClick={() => toggleDone(sel.date)}
                  >
                    {done[sel.date] ? "Done ✓ — mark as not done" : "Mark this session as done"}
                  </button>
                </div>
              )}

              {!selected && (
                <p className="note" style={{ marginTop: 12 }}>
                  Tap a highlighted day to see what to study that day, then mark it done.
                </p>
              )}

              <div className="divider">
                <span>REMIND ME BY EMAIL</span>
              </div>

              <div className="skill-card while-card">
                <h2>Get an email alarm for your next session</h2>
                <p className="muted">
                  Pick a date and time — we email you a calendar invite that rings at that moment.
                </p>

                <div className="reminder-row">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    aria-label="Email address"
                  />
                  <input
                    type="date"
                    value={remDate}
                    onChange={(e) => setRemDate(e.target.value)}
                    aria-label="Reminder date"
                  />
                  <input
                    type="time"
                    value={remTime}
                    onChange={(e) => setRemTime(e.target.value)}
                    aria-label="Reminder time"
                  />
                  <button
                    className="primary"
                    onClick={setReminder}
                    disabled={remStatus === "Sending…"}
                  >
                    {remStatus === "Sending…" ? "Sending…" : "Set reminder"}
                  </button>
                </div>

                {remStatus && remStatus !== "Sending…" && <p className="muted">{remStatus}</p>}

                <div className="reminder-links">
                  <a className="button-link" href={mailtoHref}>
                    Send it from your email app
                  </a>
                  <a
                    className="button-link"
                    href={`/api/reminder?skill=${encodeURIComponent(skill.trim() || plan.title)}&date=${remDate}&time=${remTime}`}
                  >
                    Download the calendar alarm (.ics)
                  </a>
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </>
  );
}
